from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_roles
from ..models import Room
from ..schemas import RoomCreateRequest, RoomUpdateRequest
from ..serializers import room_to_json

router = APIRouter(prefix="/rooms", tags=["rooms"])


@router.get("")
def list_rooms(
    buildingId: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Room)
    if buildingId:
        query = query.filter(Room.building_id == buildingId)
    items = query.order_by(Room.id).all()
    if search:
        needle = search.lower()
        items = [
            r
            for r in items
            if any(needle in str(v or "").lower() for v in (r.number, r.building, r.type, r.floor))
        ]
    return [room_to_json(r) for r in items]


@router.post("", status_code=201)
def create_room(
    payload: RoomCreateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    max_n = 0
    for (value,) in db.query(Room.id).all():
        if value and value.startswith("RM-") and value[3:].isdigit():
            max_n = max(max_n, int(value[3:]))
    room = Room(
        id=f"RM-{str(max_n + 1).zfill(3)}",
        number=payload.number,
        building_id=payload.buildingId,
        building=payload.building,
        floor=payload.floor,
        type=payload.type,
        status=payload.status or "ACTIVE",
    )
    db.add(room)
    db.commit()
    db.refresh(room)
    return room_to_json(room)


@router.put("/{room_id}")
def update_room(
    room_id: str,
    payload: RoomUpdateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    room = db.get(Room, room_id)
    if room is None:
        raise HTTPException(status_code=404, detail="Room not found.")
    data = payload.model_dump(exclude_unset=True)
    if "buildingId" in data:
        room.building_id = data.pop("buildingId")
    for key, value in data.items():
        setattr(room, key, value)
    db.commit()
    db.refresh(room)
    return room_to_json(room)


@router.delete("/{room_id}")
def delete_room(
    room_id: str,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    room = db.get(Room, room_id)
    if room is None:
        raise HTTPException(status_code=404, detail="Room not found.")
    db.delete(room)
    db.commit()
    return {"success": True}
