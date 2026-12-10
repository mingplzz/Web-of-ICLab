from datetime import date, datetime
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.constants import MemberTrack
from app.models.attendance import AttendanceCheckin
from app.models.user import MemberProfile, User
from app.schemas.attendance import AdminCheckinResponse, CheckinResponse
from app.services import storage_service


def create_my_checkin(
    db: Session,
    user: User,
    *,
    file_bytes: bytes,
    filename: str | None,
    content_type: str | None,
    note: str | None = None,
) -> CheckinResponse:
    photo_url = storage_service.upload_image(
        file_bytes=file_bytes,
        filename=filename,
        content_type=content_type,
        folder="checkins",
    )

    tz = ZoneInfo(settings.APP_TIMEZONE)
    now_local = datetime.now(tz)

    checkin = AttendanceCheckin(
        user_id=user.id,
        checkin_date=now_local.date(),
        checkin_time=now_local,
        photo_url=photo_url,
        note=note.strip() if note else None,
    )

    try:
        db.add(checkin)
        db.commit()
        db.refresh(checkin)
    except Exception:
        db.rollback()
        storage_service.delete_file_by_url(photo_url)
        raise

    return CheckinResponse.model_validate(checkin)


def list_my_checkins(
    db: Session,
    user: User,
    *,
    from_date: date | None = None,
    to_date: date | None = None,
) -> list[CheckinResponse]:
    stmt = select(AttendanceCheckin).where(AttendanceCheckin.user_id == user.id)
    if from_date is not None:
        stmt = stmt.where(AttendanceCheckin.checkin_date >= from_date)
    if to_date is not None:
        stmt = stmt.where(AttendanceCheckin.checkin_date <= to_date)

    stmt = stmt.order_by(AttendanceCheckin.checkin_time.desc())
    records = db.scalars(stmt).all()
    return [CheckinResponse.model_validate(r) for r in records]


def admin_list_checkins(
    db: Session,
    *,
    checkin_date: date | None = None,
    from_date: date | None = None,
    to_date: date | None = None,
    user_id: UUID | None = None,
    track: MemberTrack | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[AdminCheckinResponse], int]:
    base_query = (
        select(AttendanceCheckin)
        .join(User, AttendanceCheckin.user_id == User.id)
        .outerjoin(MemberProfile, User.id == MemberProfile.user_id)
    )

    if checkin_date is not None:
        base_query = base_query.where(AttendanceCheckin.checkin_date == checkin_date)
    if from_date is not None:
        base_query = base_query.where(AttendanceCheckin.checkin_date >= from_date)
    if to_date is not None:
        base_query = base_query.where(AttendanceCheckin.checkin_date <= to_date)
    if user_id is not None:
        base_query = base_query.where(AttendanceCheckin.user_id == user_id)
    if track is not None:
        base_query = base_query.where(MemberProfile.track == track.value)

    total = db.scalar(select(func.count()).select_from(base_query.subquery())) or 0

    stmt = (
        base_query.options(
            joinedload(AttendanceCheckin.user).joinedload(User.profile),
        )
        .order_by(AttendanceCheckin.checkin_time.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    records = db.scalars(stmt).unique().all()

    items: list[AdminCheckinResponse] = []
    for rec in records:
        profile = rec.user.profile if rec.user else None
        items.append(
            AdminCheckinResponse(
                id=rec.id,
                user_id=rec.user_id,
                checkin_date=rec.checkin_date,
                checkin_time=rec.checkin_time,
                photo_url=rec.photo_url,
                note=rec.note,
                member_email=rec.user.email if rec.user else None,
                member_full_name=profile.full_name if profile else None,
                member_student_id=profile.student_id if profile else None,
                member_track=MemberTrack(profile.track) if profile else None,
            )
        )
    return items, total
