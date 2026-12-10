from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.db.session import get_db
from app.schemas.common import APIResponse, ok_response

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=APIResponse[dict[str, str]])
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        raise AppException(
            status_code=503,
            code="DATABASE_UNAVAILABLE",
            message="Không thể kết nối tới cơ sở dữ liệu.",
        ) from exc

    return ok_response(
        {"status": "ok", "database": "connected"},
        message="Service and database are healthy",
    )
