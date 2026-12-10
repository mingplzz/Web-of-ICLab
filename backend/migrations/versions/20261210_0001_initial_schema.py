"""Initial IC Design Lab schema (9 tables)

Revision ID: 20261210_0001
Revises:
Create Date: 2026-12-10 21:30:00+07:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "20261210_0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. users
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False, server_default="member"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.CheckConstraint("role IN ('admin', 'member')", name="ck_users_role"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    # 2. member_profiles
    op.create_table(
        "member_profiles",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column("student_id", sa.String(length=50), nullable=True),
        sa.Column("major", sa.String(length=255), nullable=True),
        sa.Column("cohort", sa.String(length=50), nullable=True),
        sa.Column("phone", sa.String(length=30), nullable=True),
        sa.Column(
            "track",
            sa.String(length=20),
            nullable=False,
            server_default="Unassigned",
        ),
        sa.Column("cpa", sa.Float(), nullable=True),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.CheckConstraint(
            "track IN ('Analog', 'Digital', 'Unassigned')",
            name="ck_member_profiles_track",
        ),
        sa.CheckConstraint(
            "cpa IS NULL OR (cpa >= 0.0 AND cpa <= 4.0)",
            name="ck_member_profiles_cpa_range",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id"),
        sa.UniqueConstraint("user_id"),
    )
    op.create_index("ix_member_profiles_student_id", "member_profiles", ["student_id"], unique=False)
    op.create_index("ix_member_profiles_track", "member_profiles", ["track"], unique=False)

    # 3. subject_grades
    op.create_table(
        "subject_grades",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("subject_name", sa.String(length=255), nullable=False),
        sa.Column("subject_code", sa.String(length=50), nullable=False),
        sa.Column("grade_point", sa.Float(), nullable=False),
        sa.Column("grade_letter", sa.String(length=10), nullable=False),
        sa.Column("semester", sa.String(length=50), nullable=False),
        sa.CheckConstraint(
            "grade_point >= 0.0 AND grade_point <= 4.0",
            name="ck_subject_grades_grade_point_range",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_subject_grades_user_id", "subject_grades", ["user_id"], unique=False)

    # 4. attendance_checkins
    op.create_table(
        "attendance_checkins",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("checkin_date", sa.Date(), nullable=False),
        sa.Column("checkin_time", sa.DateTime(timezone=True), nullable=False),
        sa.Column("photo_url", sa.Text(), nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_attendance_checkins_user_id", "attendance_checkins", ["user_id"], unique=False)
    op.create_index("ix_attendance_checkins_checkin_date", "attendance_checkins", ["checkin_date"], unique=False)

    # 5. training_courses
    op.create_table(
        "training_courses",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("track", sa.String(length=20), nullable=False, server_default="General"),
        sa.Column("instructor", sa.String(length=255), nullable=True),
        sa.Column("start_date", sa.Date(), nullable=True),
        sa.Column("end_date", sa.Date(), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="upcoming"),
        sa.CheckConstraint(
            "track IN ('Analog', 'Digital', 'General')",
            name="ck_training_courses_track",
        ),
        sa.CheckConstraint(
            "status IN ('upcoming', 'ongoing', 'completed')",
            name="ck_training_courses_status",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_training_courses_track", "training_courses", ["track"], unique=False)
    op.create_index("ix_training_courses_status", "training_courses", ["status"], unique=False)

    # 6. course_enrollments
    op.create_table(
        "course_enrollments",
        sa.Column("course_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "enrolled_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["course_id"], ["training_courses.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("course_id", "user_id"),
    )

    # 7. lab_events
    op.create_table(
        "lab_events",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("event_date", sa.Date(), nullable=False),
        sa.Column("is_public", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_lab_events_event_date", "lab_events", ["event_date"], unique=False)
    op.create_index("ix_lab_events_is_public", "lab_events", ["is_public"], unique=False)

    # 8. event_photos
    op.create_table(
        "event_photos",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("event_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("image_url", sa.Text(), nullable=False),
        sa.Column("caption", sa.String(length=500), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["event_id"], ["lab_events.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_event_photos_event_id", "event_photos", ["event_id"], unique=False)

    # 9. alumni
    op.create_table(
        "alumni",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column("student_id", sa.String(length=50), nullable=True),
        sa.Column("cohort", sa.String(length=50), nullable=True),
        sa.Column("track", sa.String(length=20), nullable=False),
        sa.Column("graduation_year", sa.Integer(), nullable=True),
        sa.Column("current_company", sa.String(length=255), nullable=True),
        sa.Column("position", sa.String(length=255), nullable=True),
        sa.Column("contact_info", sa.String(length=500), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.CheckConstraint("track IN ('Analog', 'Digital')", name="ck_alumni_track"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_alumni_student_id", "alumni", ["student_id"], unique=False)
    op.create_index("ix_alumni_cohort", "alumni", ["cohort"], unique=False)
    op.create_index("ix_alumni_track", "alumni", ["track"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_alumni_track", table_name="alumni")
    op.drop_index("ix_alumni_cohort", table_name="alumni")
    op.drop_index("ix_alumni_student_id", table_name="alumni")
    op.drop_table("alumni")

    op.drop_index("ix_event_photos_event_id", table_name="event_photos")
    op.drop_table("event_photos")

    op.drop_index("ix_lab_events_is_public", table_name="lab_events")
    op.drop_index("ix_lab_events_event_date", table_name="lab_events")
    op.drop_table("lab_events")

    op.drop_table("course_enrollments")

    op.drop_index("ix_training_courses_status", table_name="training_courses")
    op.drop_index("ix_training_courses_track", table_name="training_courses")
    op.drop_table("training_courses")

    op.drop_index("ix_attendance_checkins_checkin_date", table_name="attendance_checkins")
    op.drop_index("ix_attendance_checkins_user_id", table_name="attendance_checkins")
    op.drop_table("attendance_checkins")

    op.drop_index("ix_subject_grades_user_id", table_name="subject_grades")
    op.drop_table("subject_grades")

    op.drop_index("ix_member_profiles_track", table_name="member_profiles")
    op.drop_index("ix_member_profiles_student_id", table_name="member_profiles")
    op.drop_table("member_profiles")

    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
