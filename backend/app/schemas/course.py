from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.core.constants import CourseStatus, CourseTrack, MemberTrack


class CourseCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    track: CourseTrack = CourseTrack.GENERAL
    instructor: str | None = Field(default=None, max_length=255)
    start_date: date | None = None
    end_date: date | None = None
    status: CourseStatus = CourseStatus.UPCOMING

    @model_validator(mode="after")
    def validate_date_range(self) -> "CourseCreate":
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date phải lớn hơn hoặc bằng start_date.")
        return self


class CourseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    track: CourseTrack | None = None
    instructor: str | None = Field(default=None, max_length=255)
    start_date: date | None = None
    end_date: date | None = None
    status: CourseStatus | None = None

    @model_validator(mode="after")
    def validate_date_range(self) -> "CourseUpdate":
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date phải lớn hơn hoặc bằng start_date.")
        return self


class CourseEnrollRequest(BaseModel):
    user_id: UUID | None = None
    user_ids: list[UUID] | None = None

    @model_validator(mode="after")
    def validate_users_present(self) -> "CourseEnrollRequest":
        if not self.user_id and not self.user_ids:
            raise ValueError("Cần cung cấp user_id hoặc danh sách user_ids.")
        return self

    def resolved_user_ids(self) -> list[UUID]:
        ids: list[UUID] = []
        if self.user_id:
            ids.append(self.user_id)
        if self.user_ids:
            ids.extend(self.user_ids)
        # Preserve order while deduplicating
        return list(dict.fromkeys(ids))


class CourseMemberSummary(BaseModel):
    user_id: UUID
    email: str
    full_name: str | None = None
    student_id: str | None = None
    track: MemberTrack | None = None
    enrolled_at: datetime


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    description: str | None = None
    track: CourseTrack
    instructor: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    status: CourseStatus
    enrolled_count: int = 0


class CourseDetailResponse(CourseResponse):
    members: list[CourseMemberSummary] = Field(default_factory=list)


class MemberCourseResponse(BaseModel):
    id: UUID
    title: str
    description: str | None = None
    track: CourseTrack
    instructor: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    status: CourseStatus
    enrolled_at: datetime
