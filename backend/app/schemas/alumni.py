from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.core.constants import AlumniTrack


class AlumniCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=255)
    student_id: str | None = Field(default=None, max_length=50)
    cohort: str | None = Field(default=None, max_length=50)
    track: AlumniTrack
    graduation_year: int | None = Field(default=None, ge=1950, le=2100)
    current_company: str | None = Field(default=None, max_length=255)
    position: str | None = Field(default=None, max_length=255)
    contact_info: str | None = Field(default=None, max_length=500)
    note: str | None = None


class AlumniUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=255)
    student_id: str | None = Field(default=None, max_length=50)
    cohort: str | None = Field(default=None, max_length=50)
    track: AlumniTrack | None = None
    graduation_year: int | None = Field(default=None, ge=1950, le=2100)
    current_company: str | None = Field(default=None, max_length=255)
    position: str | None = Field(default=None, max_length=255)
    contact_info: str | None = Field(default=None, max_length=500)
    note: str | None = None


class AlumniResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    full_name: str
    student_id: str | None = None
    cohort: str | None = None
    track: AlumniTrack
    graduation_year: int | None = None
    current_company: str | None = None
    position: str | None = None
    contact_info: str | None = None
    note: str | None = None
