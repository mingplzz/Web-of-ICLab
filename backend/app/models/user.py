from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    String,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.constants import MemberTrack, UserRole
from app.db.base import Base

if TYPE_CHECKING:
    from app.models.attendance import AttendanceCheckin
    from app.models.course import CourseEnrollment
    from app.models.grade import SubjectGrade


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "role IN ('admin', 'member')",
            name="ck_users_role",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
        index=True,
    )
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=UserRole.MEMBER.value,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    profile: Mapped[MemberProfile | None] = relationship(
        "MemberProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    subject_grades: Mapped[list[SubjectGrade]] = relationship(
        "SubjectGrade",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    attendance_checkins: Mapped[list[AttendanceCheckin]] = relationship(
        "AttendanceCheckin",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    course_enrollments: Mapped[list[CourseEnrollment]] = relationship(
        "CourseEnrollment",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class MemberProfile(Base):
    __tablename__ = "member_profiles"
    __table_args__ = (
        CheckConstraint(
            "track IN ('Analog', 'Digital', 'Unassigned')",
            name="ck_member_profiles_track",
        ),
        CheckConstraint(
            "cpa IS NULL OR (cpa >= 0.0 AND cpa <= 4.0)",
            name="ck_member_profiles_cpa_range",
        ),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
        unique=True,
        nullable=False,
    )
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    student_id: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
        index=True,
    )
    major: Mapped[str | None] = mapped_column(String(255), nullable=True)
    cohort: Mapped[str | None] = mapped_column(String(50), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    track: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=MemberTrack.UNASSIGNED.value,
        index=True,
    )
    cpa: Mapped[float | None] = mapped_column(Float, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    user: Mapped[User] = relationship("User", back_populates="profile")
