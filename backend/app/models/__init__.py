from app.models.alumni import Alumni
from app.models.attendance import AttendanceCheckin
from app.models.course import CourseEnrollment, TrainingCourse
from app.models.event import EventPhoto, LabEvent
from app.models.grade import SubjectGrade
from app.models.user import MemberProfile, User

__all__ = [
    "Alumni",
    "AttendanceCheckin",
    "CourseEnrollment",
    "EventPhoto",
    "LabEvent",
    "MemberProfile",
    "SubjectGrade",
    "TrainingCourse",
    "User",
]
