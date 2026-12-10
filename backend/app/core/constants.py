from enum import StrEnum


class UserRole(StrEnum):
    ADMIN = "admin"
    MEMBER = "member"


class MemberTrack(StrEnum):
    ANALOG = "Analog"
    DIGITAL = "Digital"
    UNASSIGNED = "Unassigned"


class CourseTrack(StrEnum):
    ANALOG = "Analog"
    DIGITAL = "Digital"
    GENERAL = "General"


class CourseStatus(StrEnum):
    UPCOMING = "upcoming"
    ONGOING = "ongoing"
    COMPLETED = "completed"


class AlumniTrack(StrEnum):
    ANALOG = "Analog"
    DIGITAL = "Digital"
