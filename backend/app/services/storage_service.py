import logging
import mimetypes
import uuid
from pathlib import Path
from urllib.parse import quote

import httpx

from app.core.config import settings
from app.core.exceptions import AppException

logger = logging.getLogger(__name__)

ALLOWED_IMAGE_CONTENT_TYPES: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


def _get_storage_credentials() -> tuple[str, str, str]:
    supabase_url = (settings.SUPABASE_URL or "").rstrip("/")
    service_key = (settings.SUPABASE_SERVICE_ROLE_KEY or "").strip()
    bucket = settings.SUPABASE_STORAGE_BUCKET.strip()

    if not supabase_url or not service_key:
        raise AppException(
            status_code=503,
            code="STORAGE_NOT_CONFIGURED",
            message=(
                "Dịch vụ lưu trữ ảnh chưa được cấu hình "
                "(thiếu SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY)."
            ),
        )
    return supabase_url, service_key, bucket


def _resolve_content_type_and_ext(
    filename: str | None,
    content_type: str | None,
) -> tuple[str, str]:
    normalized_ct = (content_type or "").split(";")[0].strip().lower()
    if normalized_ct in ALLOWED_IMAGE_CONTENT_TYPES:
        return normalized_ct, ALLOWED_IMAGE_CONTENT_TYPES[normalized_ct]

    if filename:
        guessed_ct, _ = mimetypes.guess_type(filename)
        if guessed_ct and guessed_ct.lower() in ALLOWED_IMAGE_CONTENT_TYPES:
            ct = guessed_ct.lower()
            return ct, ALLOWED_IMAGE_CONTENT_TYPES[ct]

        ext = Path(filename).suffix.lower()
        for ct_key, allowed_ext in ALLOWED_IMAGE_CONTENT_TYPES.items():
            if ext == allowed_ext:
                return ct_key, allowed_ext

    raise AppException(
        status_code=400,
        code="INVALID_FILE_TYPE",
        message="Chỉ hỗ trợ tải lên tệp ảnh định dạng JPEG, PNG, WEBP hoặc GIF.",
    )


def upload_image(
    *,
    file_bytes: bytes,
    filename: str | None,
    content_type: str | None,
    folder: str,
) -> str:
    """Upload an image to Supabase Storage bucket `lab-media` and return its public URL."""
    if not file_bytes:
        raise AppException(
            status_code=400,
            code="EMPTY_FILE",
            message="Tệp ảnh tải lên không được để trống.",
        )

    if len(file_bytes) > MAX_IMAGE_SIZE_BYTES:
        raise AppException(
            status_code=413,
            code="FILE_TOO_LARGE",
            message="Kích thước ảnh vượt quá giới hạn cho phép (tối đa 10MB).",
        )

    resolved_ct, ext = _resolve_content_type_and_ext(filename, content_type)
    supabase_url, service_key, bucket = _get_storage_credentials()

    clean_folder = folder.strip("/")
    object_path = f"{clean_folder}/{uuid.uuid4().hex}{ext}"
    encoded_path = quote(object_path, safe="/")
    upload_url = f"{supabase_url}/storage/v1/object/{bucket}/{encoded_path}"

    headers = {
        "Authorization": f"Bearer {service_key}",
        "apikey": service_key,
        "Content-Type": resolved_ct,
        "x-upsert": "false",
    }

    try:
        response = httpx.post(
            upload_url,
            content=file_bytes,
            headers=headers,
            timeout=30.0,
        )
    except httpx.HTTPError as exc:
        logger.exception("HTTP error uploading image to Supabase Storage.")
        raise AppException(
            status_code=502,
            code="STORAGE_UPLOAD_FAILED",
            message="Không thể kết nối tới dịch vụ lưu trữ ảnh.",
        ) from exc

    if response.status_code not in (200, 201):
        logger.error(
            "Supabase Storage upload failed: status=%s body=%s",
            response.status_code,
            response.text,
        )
        raise AppException(
            status_code=502,
            code="STORAGE_UPLOAD_FAILED",
            message="Tải ảnh lên Supabase Storage thất bại.",
        )

    return f"{supabase_url}/storage/v1/object/public/{bucket}/{encoded_path}"


def delete_file_by_url(public_url: str) -> None:
    """Best-effort delete of an object in Supabase Storage given its public URL."""
    supabase_url = (settings.SUPABASE_URL or "").rstrip("/")
    service_key = (settings.SUPABASE_SERVICE_ROLE_KEY or "").strip()
    bucket = settings.SUPABASE_STORAGE_BUCKET.strip()

    if not supabase_url or not service_key or not public_url:
        return

    marker = f"/storage/v1/object/public/{bucket}/"
    if marker not in public_url:
        return

    object_path = public_url.split(marker, 1)[1].lstrip("/")
    if not object_path:
        return

    delete_url = f"{supabase_url}/storage/v1/object/{bucket}/{object_path}"
    headers = {
        "Authorization": f"Bearer {service_key}",
        "apikey": service_key,
    }

    try:
        response = httpx.delete(delete_url, headers=headers, timeout=15.0)
        if response.status_code not in (200, 204, 404):
            logger.warning(
                "Supabase Storage delete returned status=%s for %s",
                response.status_code,
                object_path,
            )
    except httpx.HTTPError:
        logger.warning(
            "Failed to delete file from Supabase Storage: %s",
            object_path,
            exc_info=True,
        )
