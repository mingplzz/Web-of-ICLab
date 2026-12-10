from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.core.constants import MemberTrack, UserRole
from app.schemas.grade import SubjectGradeResponse


class MemberProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: UUID
    email: EmailStr | None = None
    role: UserRole | None = None
    is_active: bool | None = None
    full_name: str
    student_id: str | None = None
    major: str | None = None
    cohort: str | None = None
    phone: str | None = None
    track: MemberTrack
    cpa: float | None = None
    updated_at: datetime


class MemberProfileSelfUpdate(BaseModel):
    """Fields that a member is allowed to update on their own profile.

    Role, is_active, and track are intentionally excluded.
    """

    full_name: str | None = Field(default=None, min_length=1, max_length=255)
    student_id: str | None = Field(default=None, max_length=50)
    major: str | None = Field(default=None, max_length=255)
    cohort: str | None = Field(default=None, max_length=50)
    phone: str | None = Field(default=None, max_length=30)
    cpa: float | None = Field(default=None, ge=0.0, le=4.0)


class AdminMemberCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    role: UserRole = UserRole.MEMBER
    is_active: bool = True
    full_name: str = Field(min_length=1, max_length=255)
    student_id: str | None = Field(default=None, max_length=50)
    major: str | None = Field(default=None, max_length=255)
    cohort: str | None = Field(default=None, max_length=50)
    phone: str | None = Field(default=None, max_length=30)
    track: MemberTrack = MemberTrack.UNASSIGNED
    cpa: float | None = Field(default=None, ge=0.0, le=4.0)


class AdminMemberUpdate(BaseModel):
    email: EmailStr | None = None
    password: str | None = Field(default=None, min_length=6, max_length=128)
    role: UserRole | None = None
    is_active: bool | None = None
    full_name: str | None = Field(default=None, min_length=1, max_length=255)
    student_id: str | None = Field(default=None, max_length=50)
    major: str | None = Field(default=None, max_length=255)
    cohort: str | None = Field(default=None, max_length=50)
    phone: str | None = Field(default=None, max_length=30)
    track: MemberTrack | None = None
    cpa: float | None = Field(default=None, ge=0.0, le=4.0)


class AdminMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    role: UserRole
    is_active: bool
    created_at: datetime
    profile: MemberProfileResponse | None = None
    subject_grades: list[SubjectGradeResponse] = Field(default_factory=list)
