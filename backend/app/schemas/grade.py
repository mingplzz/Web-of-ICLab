from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class SubjectGradeCreate(BaseModel):
    subject_name: str = Field(min_length=1, max_length=255)
    subject_code: str = Field(min_length=1, max_length=50)
    grade_point: float = Field(ge=0.0, le=4.0)
    grade_letter: str = Field(min_length=1, max_length=10)
    semester: str = Field(min_length=1, max_length=50)


class SubjectGradeUpdate(BaseModel):
    subject_name: str | None = Field(default=None, min_length=1, max_length=255)
    subject_code: str | None = Field(default=None, min_length=1, max_length=50)
    grade_point: float | None = Field(default=None, ge=0.0, le=4.0)
    grade_letter: str | None = Field(default=None, min_length=1, max_length=10)
    semester: str | None = Field(default=None, min_length=1, max_length=50)


class SubjectGradeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    subject_name: str
    subject_code: str
    grade_point: float
    grade_letter: str
    semester: str
