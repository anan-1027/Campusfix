from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_roles
from ..ids import now_iso
from ..models import Building, Complaint, Room
from ..schemas import BuildingCreateRequest, BuildingUpdateRequest
from ..serializers import building_to_json

router = APIRouter(prefix="/buildings", tags=["buildings"])


def _serialize(db: Session, building: Building) -> dict:
    rooms = db.query(Room).filter(Room.building_id == building.id).count()
    complaints = db.query(Complaint).filter(Complaint.building_id == building.id).count()
    return building_to_json(building, rooms, complaints)


@router.get("")
def list_buildings(search: str | None = None, db: Session = Depends(get_db)):
    items = db.query(Building).order_by(Building.id).all()
    if search:
        needle = search.lower()
        items = [
            b
            for b in items
            if any(needle in str(v or "").lower() for v in (b.name, b.code, b.description))
        ]
    return [_serialize(db, b) for b in items]


@router.get("/{building_id}")
def get_building(building_id: str, db: Session = Depends(get_db)):
    building = db.get(Building, building_id)
    if building is None:
        raise HTTPException(status_code=404, detail="Building not found.")
    return _serialize(db, building)


@router.post("", status_code=201)
def create_building(
    payload: BuildingCreateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    max_n = 0
    for (value,) in db.query(Building.id).all():
        if value and value.startswith("BLD-") and value[4:].isdigit():
            max_n = max(max_n, int(value[4:]))
    building = Building(
        id=f"BLD-{str(max_n + 1).zfill(3)}",
        name=payload.name.strip(),
        code=payload.code,
        description=payload.description,
        status=payload.status or "ACTIVE",
        created_at=now_iso()[:10],
    )
    db.add(building)
    db.commit()
    db.refresh(building)
    return _serialize(db, building)


@router.put("/{building_id}")
def update_building(
    building_id: str,
    payload: BuildingUpdateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    building = db.get(Building, building_id)
    if building is None:
        raise HTTPException(status_code=404, detail="Building not found.")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(building, key, value)
    db.commit()
    db.refresh(building)
    return _serialize(db, building)


@router.delete("/{building_id}")
def delete_building(
    building_id: str,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    building = db.get(Building, building_id)
    if building is None:
        raise HTTPException(status_code=404, detail="Building not found.")
    db.delete(building)
    db.commit()
    return {"success": True}
