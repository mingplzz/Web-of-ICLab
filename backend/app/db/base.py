from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


def import_all_models() -> None:
    """Import all ORM models so SQLAlchemy metadata is complete for Alembic."""
    import app.models.alumni  # noqa: F401
    import app.models.attendance  # noqa: F401
    import app.models.course  # noqa: F401
    import app.models.event  # noqa: F401
    import app.models.grade  # noqa: F401
    import app.models.user  # noqa: F401
