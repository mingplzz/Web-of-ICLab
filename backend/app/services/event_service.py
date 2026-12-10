from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import AppException
from app.models.event import EventPhoto, LabEvent
from app.schemas.event import (
    EventCreate,
    EventPhotoResponse,
    EventResponse,
    EventUpdate,
)
from app.services import storage_service


def list_public_events(db: Session) -> list[EventResponse]:
    stmt = (
        select(LabEvent)
        .options(selectinload(LabEvent.photos))
        .where(LabEvent.is_public.is_(True))
        .order_by(LabEvent.event_date.desc(), LabEvent.created_at.desc())
    )
    events = db.scalars(stmt).unique().all()
    return [EventResponse.model_validate(event) for event in events]


def admin_list_events(
    db: Session,
    *,
    is_public: bool | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[EventResponse], int]:
    base_query = select(LabEvent)
    if is_public is not None:
        base_query = base_query.where(LabEvent.is_public == is_public)

    total = db.scalar(select(func.count()).select_from(base_query.subquery())) or 0

    stmt = (
        base_query.options(selectinload(LabEvent.photos))
        .order_by(LabEvent.event_date.desc(), LabEvent.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    events = db.scalars(stmt).unique().all()
    return [EventResponse.model_validate(event) for event in events], total


def admin_get_event(db: Session, event_id: UUID) -> EventResponse:
    stmt = (
        select(LabEvent)
        .options(selectinload(LabEvent.photos))
        .where(LabEvent.id == event_id)
    )
    event = db.scalar(stmt)
    if not event:
        raise AppException(
            status_code=404,
            code="EVENT_NOT_FOUND",
            message="Không tìm thấy sự kiện.",
        )
    return EventResponse.model_validate(event)


def admin_create_event(db: Session, payload: EventCreate) -> EventResponse:
    event = LabEvent(
        title=payload.title.strip(),
        description=payload.description,
        event_date=payload.event_date,
        is_public=payload.is_public,
    )
    db.add(event)
    db.commit()
    return admin_get_event(db, event.id)


def admin_update_event(
    db: Session,
    event_id: UUID,
    payload: EventUpdate,
) -> EventResponse:
    event = db.get(LabEvent, event_id)
    if not event:
        raise AppException(
            status_code=404,
            code="EVENT_NOT_FOUND",
            message="Không tìm thấy sự kiện.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    if "title" in update_data and update_data["title"] is not None:
        update_data["title"] = update_data["title"].strip()

    for field, value in update_data.items():
        if field in ("title", "event_date", "is_public") and value is None:
            continue
        setattr(event, field, value)

    db.commit()
    return admin_get_event(db, event_id)


def admin_delete_event(db: Session, event_id: UUID) -> None:
    stmt = (
        select(LabEvent)
        .options(selectinload(LabEvent.photos))
        .where(LabEvent.id == event_id)
    )
    event = db.scalar(stmt)
    if not event:
        raise AppException(
            status_code=404,
            code="EVENT_NOT_FOUND",
            message="Không tìm thấy sự kiện.",
        )

    photo_urls = [photo.image_url for photo in event.photos]
    db.delete(event)
    db.commit()

    for url in photo_urls:
        storage_service.delete_file_by_url(url)


def admin_upload_event_photo(
    db: Session,
    event_id: UUID,
    *,
    file_bytes: bytes,
    filename: str | None,
    content_type: str | None,
    caption: str | None = None,
) -> EventPhotoResponse:
    event = db.get(LabEvent, event_id)
    if not event:
        raise AppException(
            status_code=404,
            code="EVENT_NOT_FOUND",
            message="Không tìm thấy sự kiện.",
        )

    image_url = storage_service.upload_image(
        file_bytes=file_bytes,
        filename=filename,
        content_type=content_type,
        folder="events",
    )

    photo = EventPhoto(
        event_id=event_id,
        image_url=image_url,
        caption=caption.strip() if caption else None,
    )
    try:
        db.add(photo)
        db.commit()
        db.refresh(photo)
    except Exception:
        db.rollback()
        storage_service.delete_file_by_url(image_url)
        raise

    return EventPhotoResponse.model_validate(photo)


def admin_delete_event_photo(
    db: Session,
    event_id: UUID,
    photo_id: UUID,
) -> None:
    photo = db.get(EventPhoto, photo_id)
    if not photo or photo.event_id != event_id:
        raise AppException(
            status_code=404,
            code="EVENT_PHOTO_NOT_FOUND",
            message="Không tìm thấy ảnh sự kiện.",
        )

    image_url = photo.image_url
    db.delete(photo)
    db.commit()
    storage_service.delete_file_by_url(image_url)
