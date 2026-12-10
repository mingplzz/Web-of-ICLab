from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.constants import AlumniTrack
from app.core.exceptions import AppException
from app.models.alumni import Alumni
from app.schemas.alumni import AlumniCreate, AlumniResponse, AlumniUpdate


def admin_list_alumni(
    db: Session,
    *,
    track: AlumniTrack | None = None,
    cohort: str | None = None,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[AlumniResponse], int]:
    base_query = select(Alumni)

    if track is not None:
        base_query = base_query.where(Alumni.track == track.value)
    if cohort:
        base_query = base_query.where(Alumni.cohort.ilike(cohort.strip()))
    if search:
        pattern = f"%{search.strip()}%"
        base_query = base_query.where(
            or_(
                Alumni.full_name.ilike(pattern),
                Alumni.student_id.ilike(pattern),
                Alumni.current_company.ilike(pattern),
            )
        )

    total = db.scalar(select(func.count()).select_from(base_query.subquery())) or 0

    stmt = (
        base_query.order_by(
            Alumni.graduation_year.desc().nullslast(),
            Alumni.full_name.asc(),
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    records = db.scalars(stmt).all()
    return [AlumniResponse.model_validate(r) for r in records], total


def admin_get_alumni(db: Session, alumni_id: UUID) -> AlumniResponse:
    record = db.get(Alumni, alumni_id)
    if not record:
        raise AppException(
            status_code=404,
            code="ALUMNI_NOT_FOUND",
            message="Không tìm thấy thông tin cựu sinh viên.",
        )
    return AlumniResponse.model_validate(record)


def admin_create_alumni(db: Session, payload: AlumniCreate) -> AlumniResponse:
    record = Alumni(
        full_name=payload.full_name.strip(),
        student_id=payload.student_id.strip() if payload.student_id else None,
        cohort=payload.cohort.strip() if payload.cohort else None,
        track=payload.track.value,
        graduation_year=payload.graduation_year,
        current_company=(
            payload.current_company.strip() if payload.current_company else None
        ),
        position=payload.position.strip() if payload.position else None,
        contact_info=payload.contact_info.strip() if payload.contact_info else None,
        note=payload.note,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return AlumniResponse.model_validate(record)


def admin_update_alumni(
    db: Session,
    alumni_id: UUID,
    payload: AlumniUpdate,
) -> AlumniResponse:
    record = db.get(Alumni, alumni_id)
    if not record:
        raise AppException(
            status_code=404,
            code="ALUMNI_NOT_FOUND",
            message="Không tìm thấy thông tin cựu sinh viên.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ("full_name", "track") and value is None:
            continue
        if field == "track" and value is not None:
            value = value.value
        elif isinstance(value, str) and field != "note":
            value = value.strip()
        setattr(record, field, value)

    db.commit()
    db.refresh(record)
    return AlumniResponse.model_validate(record)


def admin_delete_alumni(db: Session, alumni_id: UUID) -> None:
    record = db.get(Alumni, alumni_id)
    if not record:
        raise AppException(
            status_code=404,
            code="ALUMNI_NOT_FOUND",
            message="Không tìm thấy thông tin cựu sinh viên.",
        )
    db.delete(record)
    db.commit()
