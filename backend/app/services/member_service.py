from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.constants import CourseStatus, CourseTrack, MemberTrack, UserRole
from app.core.exceptions import AppException
from app.core.security import hash_password
from app.models.course import CourseEnrollment, TrainingCourse
from app.models.grade import SubjectGrade
from app.models.user import MemberProfile, User
from app.schemas.course import MemberCourseResponse
from app.schemas.grade import (
    SubjectGradeCreate,
    SubjectGradeResponse,
    SubjectGradeUpdate,
)
from app.schemas.member import (
    AdminMemberCreate,
    AdminMemberResponse,
    AdminMemberUpdate,
    MemberProfileResponse,
    MemberProfileSelfUpdate,
)


def _serialize_profile(user: User, profile: MemberProfile) -> MemberProfileResponse:
    return MemberProfileResponse(
        user_id=profile.user_id,
        email=user.email,
        role=UserRole(user.role),
        is_active=user.is_active,
        full_name=profile.full_name,
        student_id=profile.student_id,
        major=profile.major,
        cohort=profile.cohort,
        phone=profile.phone,
        track=MemberTrack(profile.track),
        cpa=profile.cpa,
        updated_at=profile.updated_at,
    )


def _serialize_admin_member(user: User) -> AdminMemberResponse:
    profile_resp = (
        _serialize_profile(user, user.profile) if user.profile is not None else None
    )
    grades_resp = [
        SubjectGradeResponse.model_validate(grade)
        for grade in user.subject_grades
    ]
    return AdminMemberResponse(
        id=user.id,
        email=user.email,
        role=UserRole(user.role),
        is_active=user.is_active,
        created_at=user.created_at,
        profile=profile_resp,
        subject_grades=grades_resp,
    )


# ---------------------------------------------------------------------------
# Member Self-Service
# ---------------------------------------------------------------------------


def get_my_profile(db: Session, user: User) -> MemberProfileResponse:
    profile = db.get(MemberProfile, user.id)
    if not profile:
        raise AppException(
            status_code=404,
            code="PROFILE_NOT_FOUND",
            message="Không tìm thấy hồ sơ cá nhân của thành viên.",
        )
    return _serialize_profile(user, profile)


def update_my_profile(
    db: Session,
    user: User,
    payload: MemberProfileSelfUpdate,
) -> MemberProfileResponse:
    profile = db.get(MemberProfile, user.id)
    if not profile:
        raise AppException(
            status_code=404,
            code="PROFILE_NOT_FOUND",
            message="Không tìm thấy hồ sơ cá nhân của thành viên.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "full_name" and value is None:
            continue
        setattr(profile, field, value)

    db.commit()
    db.refresh(profile)
    return _serialize_profile(user, profile)


def list_my_grades(db: Session, user: User) -> list[SubjectGradeResponse]:
    stmt = (
        select(SubjectGrade)
        .where(SubjectGrade.user_id == user.id)
        .order_by(SubjectGrade.semester.desc(), SubjectGrade.subject_code.asc())
    )
    grades = db.scalars(stmt).all()
    return [SubjectGradeResponse.model_validate(g) for g in grades]


def create_my_grade(
    db: Session,
    user: User,
    payload: SubjectGradeCreate,
) -> SubjectGradeResponse:
    grade = SubjectGrade(
        user_id=user.id,
        subject_name=payload.subject_name.strip(),
        subject_code=payload.subject_code.strip().upper(),
        grade_point=payload.grade_point,
        grade_letter=payload.grade_letter.strip().upper(),
        semester=payload.semester.strip(),
    )
    db.add(grade)
    db.commit()
    db.refresh(grade)
    return SubjectGradeResponse.model_validate(grade)


def update_my_grade(
    db: Session,
    user: User,
    grade_id: UUID,
    payload: SubjectGradeUpdate,
) -> SubjectGradeResponse:
    grade = db.get(SubjectGrade, grade_id)
    if not grade or grade.user_id != user.id:
        raise AppException(
            status_code=404,
            code="GRADE_NOT_FOUND",
            message="Không tìm thấy bản ghi điểm môn học.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    if "subject_name" in update_data and update_data["subject_name"] is not None:
        update_data["subject_name"] = update_data["subject_name"].strip()
    if "subject_code" in update_data and update_data["subject_code"] is not None:
        update_data["subject_code"] = update_data["subject_code"].strip().upper()
    if "grade_letter" in update_data and update_data["grade_letter"] is not None:
        update_data["grade_letter"] = update_data["grade_letter"].strip().upper()
    if "semester" in update_data and update_data["semester"] is not None:
        update_data["semester"] = update_data["semester"].strip()

    for field, value in update_data.items():
        setattr(grade, field, value)

    db.commit()
    db.refresh(grade)
    return SubjectGradeResponse.model_validate(grade)


def delete_my_grade(db: Session, user: User, grade_id: UUID) -> None:
    grade = db.get(SubjectGrade, grade_id)
    if not grade or grade.user_id != user.id:
        raise AppException(
            status_code=404,
            code="GRADE_NOT_FOUND",
            message="Không tìm thấy bản ghi điểm môn học.",
        )
    db.delete(grade)
    db.commit()


def list_my_courses(db: Session, user: User) -> list[MemberCourseResponse]:
    stmt = (
        select(CourseEnrollment)
        .options(joinedload(CourseEnrollment.course))
        .where(CourseEnrollment.user_id == user.id)
        .order_by(CourseEnrollment.enrolled_at.desc())
    )
    enrollments = db.scalars(stmt).all()
    results: list[MemberCourseResponse] = []
    for enrollment in enrollments:
        course: TrainingCourse = enrollment.course
        results.append(
            MemberCourseResponse(
                id=course.id,
                title=course.title,
                description=course.description,
                track=CourseTrack(course.track),
                instructor=course.instructor,
                start_date=course.start_date,
                end_date=course.end_date,
                status=CourseStatus(course.status),
                enrolled_at=enrollment.enrolled_at,
            )
        )
    return results


# ---------------------------------------------------------------------------
# Admin Member Management
# ---------------------------------------------------------------------------


def admin_list_members(
    db: Session,
    *,
    track: MemberTrack | None = None,
    search: str | None = None,
    is_active: bool | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[AdminMemberResponse], int]:
    base_query = select(User).outerjoin(MemberProfile, User.id == MemberProfile.user_id)

    if track is not None:
        base_query = base_query.where(MemberProfile.track == track.value)
    if is_active is not None:
        base_query = base_query.where(User.is_active == is_active)
    if search:
        pattern = f"%{search.strip()}%"
        base_query = base_query.where(
            or_(
                MemberProfile.full_name.ilike(pattern),
                MemberProfile.student_id.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    total = db.scalar(select(func.count()).select_from(base_query.subquery())) or 0

    stmt = (
        base_query.options(
            joinedload(User.profile),
            selectinload(User.subject_grades),
        )
        .order_by(User.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    users = db.scalars(stmt).unique().all()
    return [_serialize_admin_member(u) for u in users], total


def admin_create_member(
    db: Session,
    payload: AdminMemberCreate,
) -> AdminMemberResponse:
    normalized_email = payload.email.strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing:
        raise AppException(
            status_code=409,
            code="EMAIL_ALREADY_EXISTS",
            message="Email này đã tồn tại trong hệ thống.",
        )

    user = User(
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role=payload.role.value,
        is_active=payload.is_active,
    )
    profile = MemberProfile(
        user=user,
        full_name=payload.full_name.strip(),
        student_id=payload.student_id.strip() if payload.student_id else None,
        major=payload.major.strip() if payload.major else None,
        cohort=payload.cohort.strip() if payload.cohort else None,
        phone=payload.phone.strip() if payload.phone else None,
        track=payload.track.value,
        cpa=payload.cpa,
    )
    db.add(user)
    db.add(profile)
    db.commit()

    stmt = (
        select(User)
        .options(
            joinedload(User.profile),
            selectinload(User.subject_grades),
        )
        .where(User.id == user.id)
    )
    created_user = db.scalar(stmt)
    assert created_user is not None
    return _serialize_admin_member(created_user)


def admin_update_member(
    db: Session,
    user_id: UUID,
    payload: AdminMemberUpdate,
) -> AdminMemberResponse:
    stmt = (
        select(User)
        .options(
            joinedload(User.profile),
            selectinload(User.subject_grades),
        )
        .where(User.id == user_id)
    )
    user = db.scalar(stmt)
    if not user:
        raise AppException(
            status_code=404,
            code="MEMBER_NOT_FOUND",
            message="Không tìm thấy thành viên.",
        )

    update_data = payload.model_dump(exclude_unset=True)

    if "email" in update_data and update_data["email"] is not None:
        normalized_email = update_data["email"].strip().lower()
        if normalized_email != user.email:
            conflict = db.scalar(select(User).where(User.email == normalized_email))
            if conflict:
                raise AppException(
                    status_code=409,
                    code="EMAIL_ALREADY_EXISTS",
                    message="Email mới đã được sử dụng bởi tài khoản khác.",
                )
            user.email = normalized_email

    if "password" in update_data and update_data["password"]:
        user.password_hash = hash_password(update_data["password"])

    if "role" in update_data and update_data["role"] is not None:
        user.role = update_data["role"].value

    if "is_active" in update_data and update_data["is_active"] is not None:
        user.is_active = update_data["is_active"]

    profile_fields = ("full_name", "student_id", "major", "cohort", "phone", "track", "cpa")
    has_profile_updates = any(field in update_data for field in profile_fields)
    if has_profile_updates:
        if user.profile is None:
            user.profile = MemberProfile(
                user_id=user.id,
                full_name=update_data.get("full_name") or user.email,
                track=MemberTrack.UNASSIGNED.value,
            )
            db.add(user.profile)

        for field in profile_fields:
            if field in update_data:
                value = update_data[field]
                if field in ("full_name", "track") and value is None:
                    continue
                if field == "track" and value is not None:
                    value = value.value
                setattr(user.profile, field, value)

    db.commit()
    db.refresh(user)
    if user.profile:
        db.refresh(user.profile)

    return _serialize_admin_member(user)


def admin_delete_member(
    db: Session,
    user_id: UUID,
    current_admin_id: UUID,
) -> None:
    if user_id == current_admin_id:
        raise AppException(
            status_code=400,
            code="CANNOT_DELETE_SELF",
            message="Không thể tự xóa tài khoản Admin đang đăng nhập.",
        )

    user = db.get(User, user_id)
    if not user:
        raise AppException(
            status_code=404,
            code="MEMBER_NOT_FOUND",
            message="Không tìm thấy thành viên.",
        )
    db.delete(user)
    db.commit()
