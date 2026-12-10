from collections.abc import Callable
from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.constants import UserRole
from app.core.exceptions import AppException
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.user import User

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise AppException(
            status_code=401,
            code="AUTH_UNAUTHORIZED",
            message="Vui lòng cung cấp Bearer token hợp lệ.",
        )

    payload = decode_access_token(credentials.credentials)

    try:
        user_id = UUID(str(payload["sub"]))
    except ValueError as exc:
        raise AppException(
            status_code=401,
            code="AUTH_INVALID_TOKEN",
            message="Token xác thực chứa định danh không hợp lệ.",
        ) from exc

    user = db.get(User, user_id)
    if not user:
        raise AppException(
            status_code=401,
            code="AUTH_USER_NOT_FOUND",
            message="Tài khoản không tồn tại hoặc đã bị xóa.",
        )

    if not user.is_active:
        raise AppException(
            status_code=403,
            code="AUTH_ACCOUNT_DISABLED",
            message="Tài khoản đã bị vô hiệu hóa.",
        )

    return user


def require_roles(*allowed_roles: UserRole) -> Callable[[User], User]:
    allowed_values = {role.value for role in allowed_roles}

    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_values:
            raise AppException(
                status_code=403,
                code="FORBIDDEN",
                message="Bạn không có quyền thực hiện thao tác này.",
            )
        return current_user

    return _checker


require_member = require_roles(UserRole.MEMBER, UserRole.ADMIN)
require_admin = require_roles(UserRole.ADMIN)
