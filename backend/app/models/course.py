from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.constants import CourseStatus, CourseTrack
from app.db.base import Base

if TYPE_CHECKING:
    from app.models.user import User


class TrainingCourse(Base):
    __tablename__ = "training_courses"
    __table_args__ = (
        CheckConstraint(
            "track IN ('Analog', 'Digital', 'General')",
            name="ck_training_courses_track",
        ),
        CheckConstraint(
            "status IN ('upcoming', 'ongoing', 'completed')",
            name="ck_training_courses_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    track: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=CourseTrack.GENERAL.value,
        index=True,
    )
    instructor: Mapped[str | None] = mapped_column(String(255), nullable=True)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=CourseStatus.UPCOMING.value,
        index=True,
    )

    enrollments: Mapped[list[CourseEnrollment]] = relationship(
        "CourseEnrollment",
        back_populates="course",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class CourseEnrollment(Base):
    __tablename__ = "course_enrollments"

    course_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("training_courses.id", ondelete="CASCADE"),
        primary_key=True,
        nullable=False,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
        nullable=False,
    )
    enrolled_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    course: Mapped[TrainingCourse] = relationship(
        "TrainingCourse",
        back_populates="enrollments",
    )
    user: Mapped[User] = relationship(
        "User",
        back_populates="course_enrollments",
    )
