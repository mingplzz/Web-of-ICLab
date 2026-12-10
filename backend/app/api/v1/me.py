from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.api.v1.deps import require_member
from app.db.session import get_db
from app.models.user import User
from app.schemas.attendance import CheckinResponse
from app.schemas.common import APIResponse, ok_response
from app.schemas.course import MemberCourseResponse
from app.schemas.grade import (
    SubjectGradeCreate,
    SubjectGradeResponse,
    SubjectGradeUpdate,
)
from app.schemas.member import MemberProfileResponse, MemberProfileSelfUpdate
from app.services import attendance_service, member_service

router = APIRouter(prefix="/me", tags=["Member"])


@router.get("/profile", response_model=APIResponse[MemberProfileResponse])
def get_my_profile(
    current_user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    profile = member_service.get_my_profile(db, current_user)
    return ok_response(profile)


@router.put("/profile", response_model=APIResponse[MemberProfileResponse])
def update_my_profile(
    payload: MemberProfileSelfUpdate,
    current_user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    profile = member_service.update_my_profile(db, current_user, payload)
    return ok_response(profile, message="Cập nhật hồ sơ thành công")


@router.get("/grades", response_model=APIResponse[list[SubjectGradeResponse]])
def get_my_grades(
    current_user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    grades = member_service.list_my_grades(db, current_user)
    return ok_response(grades)


@router.post(
    "/grades",
    response_model=APIResponse[SubjectGradeResponse],
    status_code=status.HTTP_201_CREATED,
)
def create_my_grade(
    payload: SubjectGradeCreate,
    current_user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    grade = member_service.create_my_grade(db, current_user, payload)
    return ok_response(grade, message="Thêm điểm môn học thành công")


@router.put("/grades/{grade_id}", response_model=APIResponse[SubjectGradeResponse])
def update_my_grade(
    grade_id: UUID,
    payload: SubjectGradeUpdate,
    current_user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    grade = member_service.update_my_grade(db, current_user, grade_id, payload)
    return ok_response(grade, message="Cập nhật điểm môn học thành công")


@router.delete("/grades/{grade_id}", response_model=APIResponse[None])
def delete_my_grade(
    grade_id: UUID,
    current_user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    member_service.delete_my_grade(db, current_user, grade_id)
    return ok_response(None, message="Xóa điểm môn học thành công")


@router.post(
    "/checkins",
    response_model=APIResponse[CheckinResponse],
    status_code=status.HTTP_201_CREATED,
)
async def create_my_checkin(
    photo: UploadFile = File(...),
    note: str | None = Form(default=None),
    current_user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    file_bytes = await photo.read()
    checkin = attendance_service.create_my_checkin(
        db,
        current_user,
        file_bytes=file_bytes,
        filename=photo.filename,
        content_type=photo.content_type,
        note=note,
    )
    return ok_response(checkin, message="Check-in điểm danh thành công")


@router.get("/checkins", response_model=APIResponse[list[CheckinResponse]])
def get_my_checkins(
    from_date: date | None = Query(default=None),
    to_date: date | None = Query(default=None),
    current_user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    checkins = attendance_service.list_my_checkins(
        db,
        current_user,
        from_date=from_date,
        to_date=to_date,
    )
    return ok_response(checkins)


@router.get("/courses", response_model=APIResponse[list[MemberCourseResponse]])
def get_my_courses(
    current_user: User = Depends(require_member),
    db: Session = Depends(get_db),
):
    courses = member_service.list_my_courses(db, current_user)
    return ok_response(courses)
