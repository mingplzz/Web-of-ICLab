import logging

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.constants import MemberTrack, UserRole
from app.core.security import hash_password
from app.db.base import import_all_models
from app.db.session import SessionLocal
from app.models.user import MemberProfile, User

import_all_models()

logger = logging.getLogger(__name__)


def seed_first_admin(db: Session) -> User | None:
    """Create the initial Admin account if the users table is empty."""
    user_count = db.scalar(select(func.count()).select_from(User))
    if user_count and user_count > 0:
        return None

    email = (settings.FIRST_ADMIN_EMAIL or "").strip().lower()
    password = settings.FIRST_ADMIN_PASSWORD or ""

    if not email or not password:
        logger.warning(
            "Skipping initial admin seeding: FIRST_ADMIN_EMAIL or "
            "FIRST_ADMIN_PASSWORD is not configured."
        )
        return None

    admin_user = User(
        email=email,
        password_hash=hash_password(password),
        role=UserRole.ADMIN.value,
        is_active=True,
    )
    admin_profile = MemberProfile(
        user=admin_user,
        full_name=settings.FIRST_ADMIN_FULL_NAME,
        track=MemberTrack.UNASSIGNED.value,
    )
    db.add(admin_user)
    db.add(admin_profile)
    db.commit()
    db.refresh(admin_user)
    logger.info("Seeded initial admin account: %s", admin_user.email)
    return admin_user


def run_seed() -> None:
    db = SessionLocal()
    try:
        seed_first_admin(db)
    except Exception:
        db.rollback()
        logger.exception("Failed while running initial admin seeding.")
    finally:
        db.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run_seed()
