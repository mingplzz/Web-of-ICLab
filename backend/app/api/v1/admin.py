from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.api.v1.deps import require_admin
from app.core.constants import AlumniTrack, CourseStatus, CourseTrack, MemberTrack
from app.db.session import get_db
from app.models.user import User
from app.schemas.alumni import AlumniCreate, AlumniResponse, AlumniUpdate
from app.schemas.attendance import AdminCheckinResponse
from app.schemas.common import (
    APIResponse,
    PaginatedResponse,
    ok_response,
    paginated_response,
)
from app.schemas.course import (
    CourseCreate,
    CourseDetailResponse,
    CourseEnrollRequest,
    CourseResponse,
    CourseUpdate,
)
from app.schemas.event import (
    EventCreate,
    EventPhotoResponse,
    EventResponse,
    EventUpdate,
)
from app.schemas.member import (
    AdminMemberCreate,
    AdminMemberResponse,
    AdminMemberUpdate,
)
from app.services import (
    alumni_service,
    attendance_service,
    course_service,
    event_service,
    member_service,
)

router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(require_admin)],
)


# ---------------------------------------------------------------------------
# Members & Accounts
# ---------------------------------------------------------------------------


@router.get("/members", response_model=PaginatedResponse[AdminMemberResponse])
def list_members(
    track: MemberTrack | None = Query(default=None),
    search: str | None = Query(default=None, description="Tìm theo họ tên, MSSV hoặc email"),
    is_active: bool | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    items, total = member_service.admin_list_members(
        db,
        track=track,
        search=search,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )
    return paginated_response(data=items, page=page, page_size=page_size, total=total)


@router.post(
    "/members",
    response_model=APIResponse[AdminMemberResponse],
    status_code=status.HTTP_201_CREATED,
)
def create_member(
    payload: AdminMemberCreate,
    db: Session = Depends(get_db),
):
    member = member_service.admin_create_member(db, payload)
    return ok_response(member, message="Tạo tài khoản thành viên thành công")


@router.put("/members/{user_id}", response_model=APIResponse[AdminMemberResponse])
def update_member(
    user_id: UUID,
    payload: AdminMemberUpdate,
    db: Session = Depends(get_db),
):
    member = member_service.admin_update_member(db, user_id, payload)
    return ok_response(member, message="Cập nhật thông tin thành viên thành công")


@router.delete("/members/{user_id}", response_model=APIResponse[None])
def delete_member(
    user_id: UUID,
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    member_service.admin_delete_member(db, user_id, current_admin.id)
    return ok_response(None, message="Xóa tài khoản thành viên thành công")


# ---------------------------------------------------------------------------
# Attendance Check-ins
# ---------------------------------------------------------------------------


@router.get("/checkins", response_model=PaginatedResponse[AdminCheckinResponse])
def list_checkins(
    checkin_date: date | None = Query(default=None),
    from_date: date | None = Query(default=None),
    to_date: date | None = Query(default=None),
    user_id: UUID | None = Query(default=None),
    track: MemberTrack | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    items, total = attendance_service.admin_list_checkins(
        db,
        checkin_date=checkin_date,
        from_date=from_date,
        to_date=to_date,
        user_id=user_id,
        track=track,
        page=page,
        page_size=page_size,
    )
    return paginated_response(data=items, page=page, page_size=page_size, total=total)


# ---------------------------------------------------------------------------
# Training Courses & Enrollments
# ---------------------------------------------------------------------------


@router.get("/courses", response_model=PaginatedResponse[CourseResponse])
def list_courses(
    track: CourseTrack | None = Query(default=None),
    course_status: CourseStatus | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    items, total = course_service.admin_list_courses(
        db,
        track=track,
        status=course_status,
        page=page,
        page_size=page_size,
    )
    return paginated_response(data=items, page=page, page_size=page_size, total=total)


@router.get("/courses/{course_id}", response_model=APIResponse[CourseDetailResponse])
def get_course(
    course_id: UUID,
    db: Session = Depends(get_db),
):
    course = course_service.admin_get_course(db, course_id)
    return ok_response(course)


@router.post(
    "/courses",
    response_model=APIResponse[CourseResponse],
    status_code=status.HTTP_201_CREATED,
)
def create_course(
    payload: CourseCreate,
    db: Session = Depends(get_db),
):
    course = course_service.admin_create_course(db, payload)
    return ok_response(course, message="Tạo khóa training thành công")


@router.put("/courses/{course_id}", response_model=APIResponse[CourseResponse])
def update_course(
    course_id: UUID,
    payload: CourseUpdate,
    db: Session = Depends(get_db),
):
    course = course_service.admin_update_course(db, course_id, payload)
    return ok_response(course, message="Cập nhật khóa training thành công")


@router.delete("/courses/{course_id}", response_model=APIResponse[None])
def delete_course(
    course_id: UUID,
    db: Session = Depends(get_db),
):
    course_service.admin_delete_course(db, course_id)
    return ok_response(None, message="Xóa khóa training thành công")


@router.post(
    "/courses/{course_id}/members",
    response_model=APIResponse[CourseDetailResponse],
    status_code=status.HTTP_201_CREATED,
)
def enroll_course_members(
    course_id: UUID,
    payload: CourseEnrollRequest,
    db: Session = Depends(get_db),
):
    course = course_service.admin_enroll_members(db, course_id, payload)
    return ok_response(course, message="Thêm thành viên vào khóa training thành công")


@router.delete(
    "/courses/{course_id}/members/{user_id}",
    response_model=APIResponse[None],
)
def remove_course_member(
    course_id: UUID,
    user_id: UUID,
    db: Session = Depends(get_db),
):
    course_service.admin_remove_member(db, course_id, user_id)
    return ok_response(None, message="Xóa thành viên khỏi khóa training thành công")


# ---------------------------------------------------------------------------
# Lab Events & Photos
# ---------------------------------------------------------------------------


@router.get("/events", response_model=PaginatedResponse[EventResponse])
def list_events(
    is_public: bool | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    items, total = event_service.admin_list_events(
        db,
        is_public=is_public,
        page=page,
        page_size=page_size,
    )
    return paginated_response(data=items, page=page, page_size=page_size, total=total)


@router.get("/events/{event_id}", response_model=APIResponse[EventResponse])
def get_event(
    event_id: UUID,
    db: Session = Depends(get_db),
):
    event = event_service.admin_get_event(db, event_id)
    return ok_response(event)


@router.post(
    "/events",
    response_model=APIResponse[EventResponse],
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
):
    event = event_service.admin_create_event(db, payload)
    return ok_response(event, message="Tạo sự kiện thành công")


@router.put("/events/{event_id}", response_model=APIResponse[EventResponse])
def update_event(
    event_id: UUID,
    payload: EventUpdate,
    db: Session = Depends(get_db),
):
    event = event_service.admin_update_event(db, event_id, payload)
    return ok_response(event, message="Cập nhật sự kiện thành công")


@router.delete("/events/{event_id}", response_model=APIResponse[None])
def delete_event(
    event_id: UUID,
    db: Session = Depends(get_db),
):
    event_service.admin_delete_event(db, event_id)
    return ok_response(None, message="Xóa sự kiện thành công")


@router.post(
    "/events/{event_id}/photos",
    response_model=APIResponse[EventPhotoResponse],
    status_code=status.HTTP_201_CREATED,
)
async def upload_event_photo(
    event_id: UUID,
    photo: UploadFile = File(...),
    caption: str | None = Form(default=None),
    db: Session = Depends(get_db),
):
    file_bytes = await photo.read()
    saved_photo = event_service.admin_upload_event_photo(
        db,
        event_id,
        file_bytes=file_bytes,
        filename=photo.filename,
        content_type=photo.content_type,
        caption=caption,
    )
    return ok_response(saved_photo, message="Tải ảnh sự kiện lên thành công")


@router.delete(
    "/events/{event_id}/photos/{photo_id}",
    response_model=APIResponse[None],
)
def delete_event_photo(
    event_id: UUID,
    photo_id: UUID,
    db: Session = Depends(get_db),
):
    event_service.admin_delete_event_photo(db, event_id, photo_id)
    return ok_response(None, message="Xóa ảnh sự kiện thành công")


# ---------------------------------------------------------------------------
# Alumni
# ---------------------------------------------------------------------------


@router.get("/alumni", response_model=PaginatedResponse[AlumniResponse])
def list_alumni(
    track: AlumniTrack | None = Query(default=None),
    cohort: str | None = Query(default=None),
    search: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    items, total = alumni_service.admin_list_alumni(
        db,
        track=track,
        cohort=cohort,
        search=search,
        page=page,
        page_size=page_size,
    )
    return paginated_response(data=items, page=page, page_size=page_size, total=total)


@router.get("/alumni/{alumni_id}", response_model=APIResponse[AlumniResponse])
def get_alumni(
    alumni_id: UUID,
    db: Session = Depends(get_db),
):
    record = alumni_service.admin_get_alumni(db, alumni_id)
    return ok_response(record)


@router.post(
    "/alumni",
    response_model=APIResponse[AlumniResponse],
    status_code=status.HTTP_201_CREATED,
)
def create_alumni(
    payload: AlumniCreate,
    db: Session = Depends(get_db),
):
    record = alumni_service.admin_create_alumni(db, payload)
    return ok_response(record, message="Thêm cựu sinh viên thành công")


@router.put("/alumni/{alumni_id}", response_model=APIResponse[AlumniResponse])
def update_alumni(
    alumni_id: UUID,
    payload: AlumniUpdate,
    db: Session = Depends(get_db),
):
    record = alumni_service.admin_update_alumni(db, alumni_id, payload)
    return ok_response(record, message="Cập nhật cựu sinh viên thành công")


@router.delete("/alumni/{alumni_id}", response_model=APIResponse[None])
def delete_alumni(
    alumni_id: UUID,
    db: Session = Depends(get_db),
):
    alumni_service.admin_delete_alumni(db, alumni_id)
    return ok_response(None, message="Xóa cựu sinh viên thành công")
