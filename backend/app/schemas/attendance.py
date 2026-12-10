from datetime import date, datetime
from uuid import UUID
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, field_serializer

from app.core.config import settings
from app.core.constants import MemberTrack


def _to_app_timezone(dt: datetime) -> str:
    tz = ZoneInfo(settings.APP_TIMEZONE)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=tz).isoformat()
    return dt.astimezone(tz).isoformat()


class CheckinResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    checkin_date: date
    checkin_time: datetime
    photo_url: str
    note: str | None = None

    @field_serializer("checkin_time")
    def serialize_checkin_time(self, value: datetime) -> str:
        return _to_app_timezone(value)


class AdminCheckinResponse(CheckinResponse):
    member_email: str | None = None
    member_full_name: str | None = None
    member_student_id: str | None = None
    member_track: MemberTrack | None = None
