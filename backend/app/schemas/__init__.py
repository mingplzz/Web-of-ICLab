from app.schemas.alumni import AlumniCreate, AlumniResponse, AlumniUpdate
from app.schemas.attendance import AdminCheckinResponse, CheckinResponse
from app.schemas.auth import AuthUserResponse, LoginRequest, LoginResponse
from app.schemas.common import (
    APIResponse,
    ErrorBody,
    ErrorFieldDetail,
    ErrorResponse,
    PaginatedResponse,
    PaginationMeta,
    ok_response,
    paginated_response,
)
from app.schemas.course import (
    CourseCreate,
    CourseDetailResponse,
    CourseEnrollRequest,
    CourseMemberSummary,
    CourseResponse,
    CourseUpdate,
    MemberCourseResponse,
)
from app.schemas.event import (
    EventCreate,
    EventPhotoResponse,
    EventResponse,
    EventUpdate,
)
from app.schemas.grade import (
    SubjectGradeCreate,
    SubjectGradeResponse,
    SubjectGradeUpdate,
)
from app.schemas.member import (
    AdminMemberCreate,
    AdminMemberResponse,
    AdminMemberUpdate,
    MemberProfileResponse,
    MemberProfileSelfUpdate,
)

__all__ = [
    "APIResponse",
    "AdminCheckinResponse",
    "AdminMemberCreate",
    "AdminMemberResponse",
    "AdminMemberUpdate",
    "AlumniCreate",
    "AlumniResponse",
    "AlumniUpdate",
    "AuthUserResponse",
    "CheckinResponse",
    "CourseCreate",
    "CourseDetailResponse",
    "CourseEnrollRequest",
    "CourseMemberSummary",
    "CourseResponse",
    "CourseUpdate",
    "ErrorBody",
    "ErrorFieldDetail",
    "ErrorResponse",
    "EventCreate",
    "EventPhotoResponse",
    "EventResponse",
    "EventUpdate",
    "LoginRequest",
    "LoginResponse",
    "MemberCourseResponse",
    "MemberProfileResponse",
    "MemberProfileSelfUpdate",
    "PaginatedResponse",
    "PaginationMeta",
    "SubjectGradeCreate",
    "SubjectGradeResponse",
    "SubjectGradeUpdate",
    "ok_response",
    "paginated_response",
]
