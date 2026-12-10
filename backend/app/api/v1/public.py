from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.common import APIResponse, ok_response
from app.schemas.event import EventResponse
from app.services import event_service

router = APIRouter(prefix="/public", tags=["Public"])


@router.get("/events", response_model=APIResponse[list[EventResponse]])
def get_public_events(db: Session = Depends(get_db)):
    events = event_service.list_public_events(db)
    return ok_response(events)
