from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, roles_json_load
from ..models import Notification, User
from ..serializers import notification_to_json

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("")
def list_notifications(
    role: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    effective_role = user.role or role
    items = db.query(Notification).order_by(Notification.time.desc()).all()
    visible = [n for n in items if effective_role in roles_json_load(n.roles_json)]
    return [notification_to_json(n) for n in visible]


@router.post("/read-all")
def mark_all_read(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    items = db.query(Notification).all()
    for n in items:
        if user.role in roles_json_load(n.roles_json):
            n.read = True
    db.commit()
    return {"success": True}
