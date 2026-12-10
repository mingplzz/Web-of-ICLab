from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.constants import CourseStatus, CourseTrack, MemberTrack
from app.core.exceptions import AppException
from app.models.course import CourseEnrollment, TrainingCourse
from app.models.user import User
from app.schemas.course import (
    CourseCreate,
    CourseDetailResponse,
    CourseEnrollRequest,
    CourseMemberSummary,
    CourseResponse,
    CourseUpdate,
)


def _serialize_course_summary(course: TrainingCourse) -> CourseResponse:
    return CourseResponse(
        id=course.id,
        title=course.title,
        description=course.description,
        track=CourseTrack(course.track),
        instructor=course.instructor,
        start_date=course.start_date,
        end_date=course.end_date,
        status=CourseStatus(course.status),
        enrolled_count=len(course.enrollments),
    )


def _serialize_course_detail(course: TrainingCourse) -> CourseDetailResponse:
    members: list[CourseMemberSummary] = []
    for enrollment in sorted(course.enrollments, key=lambda e: e.enrolled_at):
        user = enrollment.user
        profile = user.profile if user else None
        members.append(
            CourseMemberSummary(
                user_id=enrollment.user_id,
                email=user.email if user else "",
                full_name=profile.full_name if profile else None,
                student_id=profile.student_id if profile else None,
                track=MemberTrack(profile.track) if profile else None,
                enrolled_at=enrollment.enrolled_at,
            )
        )

    return CourseDetailResponse(
        id=course.id,
        title=course.title,
        description=course.description,
        track=CourseTrack(course.track),
        instructor=course.instructor,
        start_date=course.start_date,
        end_date=course.end_date,
        status=CourseStatus(course.status),
        enrolled_count=len(members),
        members=members,
    )


def admin_list_courses(
    db: Session,
    *,
    track: CourseTrack | None = None,
    status: CourseStatus | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[CourseResponse], int]:
    base_query = select(TrainingCourse)
    if track is not None:
        base_query = base_query.where(TrainingCourse.track == track.value)
    if status is not None:
        base_query = base_query.where(TrainingCourse.status == status.value)

    total = db.scalar(select(func.count()).select_from(base_query.subquery())) or 0

    stmt = (
        base_query.options(selectinload(TrainingCourse.enrollments))
        .order_by(TrainingCourse.start_date.desc().nullslast(), TrainingCourse.title.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    courses = db.scalars(stmt).unique().all()
    return [_serialize_course_summary(c) for c in courses], total


def admin_get_course(db: Session, course_id: UUID) -> CourseDetailResponse:
    stmt = (
        select(TrainingCourse)
        .options(
            selectinload(TrainingCourse.enrollments)
            .joinedload(CourseEnrollment.user)
            .joinedload(User.profile)
        )
        .where(TrainingCourse.id == course_id)
    )
    course = db.scalar(stmt)
    if not course:
        raise AppException(
            status_code=404,
            code="COURSE_NOT_FOUND",
            message="Không tìm thấy khóa training.",
        )
    return _serialize_course_detail(course)


def admin_create_course(db: Session, payload: CourseCreate) -> CourseResponse:
    course = TrainingCourse(
        title=payload.title.strip(),
        description=payload.description,
        track=payload.track.value,
        instructor=payload.instructor.strip() if payload.instructor else None,
        start_date=payload.start_date,
        end_date=payload.end_date,
        status=payload.status.value,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return CourseResponse(
        id=course.id,
        title=course.title,
        description=course.description,
        track=CourseTrack(course.track),
        instructor=course.instructor,
        start_date=course.start_date,
        end_date=course.end_date,
        status=CourseStatus(course.status),
        enrolled_count=0,
    )


def admin_update_course(
    db: Session,
    course_id: UUID,
    payload: CourseUpdate,
) -> CourseResponse:
    stmt = (
        select(TrainingCourse)
        .options(selectinload(TrainingCourse.enrollments))
        .where(TrainingCourse.id == course_id)
    )
    course = db.scalar(stmt)
    if not course:
        raise AppException(
            status_code=404,
            code="COURSE_NOT_FOUND",
            message="Không tìm thấy khóa training.",
        )

    update_data = payload.model_dump(exclude_unset=True)
    new_start = update_data.get("start_date", course.start_date)
    new_end = update_data.get("end_date", course.end_date)
    if new_start and new_end and new_end < new_start:
        raise AppException(
            status_code=422,
            code="VALIDATION_ERROR",
            message="end_date phải lớn hơn hoặc bằng start_date.",
        )

    for field, value in update_data.items():
        if field in ("title", "track", "status") and value is None:
            continue
        if field in ("track", "status") and value is not None:
            value = value.value
        elif field in ("title", "instructor") and isinstance(value, str):
            value = value.strip()
        setattr(course, field, value)

    db.commit()
    db.refresh(course)
    return _serialize_course_summary(course)


def admin_delete_course(db: Session, course_id: UUID) -> None:
    course = db.get(TrainingCourse, course_id)
    if not course:
        raise AppException(
            status_code=404,
            code="COURSE_NOT_FOUND",
            message="Không tìm thấy khóa training.",
        )
    db.delete(course)
    db.commit()


def admin_enroll_members(
    db: Session,
    course_id: UUID,
    payload: CourseEnrollRequest,
) -> CourseDetailResponse:
    course = db.get(TrainingCourse, course_id)
    if not course:
        raise AppException(
            status_code=404,
            code="COURSE_NOT_FOUND",
            message="Không tìm thấy khóa training.",
        )

    target_user_ids = payload.resolved_user_ids()
    existing_users = set(
        db.scalars(select(User.id).where(User.id.in_(target_user_ids))).all()
    )
    missing_ids = [str(uid) for uid in target_user_ids if uid not in existing_users]
    if missing_ids:
        raise AppException(
            status_code=404,
            code="MEMBER_NOT_FOUND",
            message="Một số thành viên không tồn tại trong hệ thống.",
            details={"missing_user_ids": missing_ids},
        )

    already_enrolled = set(
        db.scalars(
            select(CourseEnrollment.user_id).where(
                CourseEnrollment.course_id == course_id,
                CourseEnrollment.user_id.in_(target_user_ids),
            )
        ).all()
    )

    for uid in target_user_ids:
        if uid not in already_enrolled:
            db.add(CourseEnrollment(course_id=course_id, user_id=uid))

    db.commit()
    return admin_get_course(db, course_id)


def admin_remove_member(db: Session, course_id: UUID, user_id: UUID) -> None:
    enrollment = db.get(CourseEnrollment, (course_id, user_id))
    if not enrollment:
        raise AppException(
            status_code=404,
            code="ENROLLMENT_NOT_FOUND",
            message="Thành viên không có trong khóa training này.",
        )
    db.delete(enrollment)
    db.commit()
