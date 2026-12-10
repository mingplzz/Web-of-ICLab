from __future__ import annotations

import uuid

from sqlalchemy import CheckConstraint, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Alumni(Base):
    __tablename__ = "alumni"
    __table_args__ = (
        CheckConstraint(
            "track IN ('Analog', 'Digital')",
            name="ck_alumni_track",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    student_id: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
        index=True,
    )
    cohort: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
        index=True,
    )
    track: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        index=True,
    )
    graduation_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    current_company: Mapped[str | None] = mapped_column(String(255), nullable=True)
    position: Mapped[str | None] = mapped_column(String(255), nullable=True)
    contact_info: Mapped[str | None] = mapped_column(String(500), nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
