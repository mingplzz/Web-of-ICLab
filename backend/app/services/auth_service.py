from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.constants import MemberTrack, UserRole
from app.core.exceptions import AppException
from app.core.security import create_access_token, verify_password
from app.models.user import User
from app.schemas.auth import AuthUserResponse, LoginRequest, LoginResponse


def authenticate_user(db: Session, payload: LoginRequest) -> LoginResponse:
    normalized_email = payload.email.strip().lower()
    stmt = (
        select(User)
        .options(joinedload(User.profile))
        .where(User.email == normalized_email)
    )
    user = db.scalar(stmt)

    if not user or not verify_password(payload.password, user.password_hash):
        raise AppException(
            status_code=401,
            code="AUTH_INVALID_CREDENTIALS",
            message="Email hoặc mật khẩu không chính xác.",
        )

    if not user.is_active:
        raise AppException(
            status_code=403,
            code="AUTH_ACCOUNT_DISABLED",
            message="Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ Admin.",
        )

    access_token, expires_in = create_access_token(
        subject=user.id,
        role=user.role,
    )

    user_info = AuthUserResponse(
        id=user.id,
        email=user.email,
        role=UserRole(user.role),
        is_active=user.is_active,
        created_at=user.created_at,
        full_name=user.profile.full_name if user.profile else None,
        student_id=user.profile.student_id if user.profile else None,
        track=MemberTrack(user.profile.track) if user.profile else None,
    )

    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=expires_in,
        role=UserRole(user.role),
        user=user_info,
    )
