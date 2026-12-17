from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_roles
from ..models import Asset, Complaint
from ..schemas import AssetCreateRequest, AssetUpdateRequest
from ..serializers import asset_to_json

router = APIRouter(prefix="/assets", tags=["assets"])


def _count(db: Session, asset_id: str) -> int:
    return db.query(Complaint).filter(Complaint.asset_id == asset_id).count()


def _serialize(db: Session, asset: Asset) -> dict:
    return asset_to_json(asset, _count(db, asset.id))


@router.get("")
def list_assets(
    category: str | None = None,
    department: str | None = None,
    building: str | None = None,
    status: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Asset)
    if category:
        query = query.filter(Asset.category == category)
    if department:
        query = query.filter(Asset.department == department)
    if building:
        query = query.filter(Asset.building == building)
    if status:
        query = query.filter(Asset.status == status)
    items = query.order_by(Asset.id).all()
    if search:
        needle = search.lower()
        items = [
            a
            for a in items
            if any(
                needle in str(v or "").lower()
                for v in (a.name, a.code, a.room, a.building, a.department)
            )
        ]
    return [_serialize(db, a) for a in items]


@router.get("/code/{code}")
def get_asset_by_code(code: str, db: Session = Depends(get_db)):
    asset = db.query(Asset).filter(func.upper(Asset.code) == code.strip().upper()).first()
    if asset is None:
        raise HTTPException(status_code=404, detail=f'No asset registered for code "{code}".')
    return _serialize(db, asset)


@router.get("/{asset_id}")
def get_asset(asset_id: str, db: Session = Depends(get_db)):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Asset not found.")
    return _serialize(db, asset)


@router.post("", status_code=201)
def create_asset(
    payload: AssetCreateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    code = payload.code.strip()
    if db.query(Asset).filter(func.upper(Asset.code) == code.upper()).first():
        raise HTTPException(status_code=400, detail=f'Asset code "{code}" already exists.')
    max_n = 0
    for (value,) in db.query(Asset.id).all():
        if value and value.startswith("AST-") and value[4:].isdigit():
            max_n = max(max_n, int(value[4:]))
    asset = Asset(
        id=f"AST-{str(max_n + 1).zfill(3)}",
        code=code,
        name=payload.name,
        category=payload.category,
        department_id=payload.departmentId,
        department=payload.department,
        building_id=payload.buildingId,
        building=payload.building,
        room=payload.room,
        room_id=payload.roomId,
        description=payload.description,
        status=payload.status or "ACTIVE",
        purchase_date=payload.purchaseDate,
        warranty_till=payload.warrantyTill,
        created_at=datetime.now().strftime("%Y-%m-%d"),
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return _serialize(db, asset)


@router.put("/{asset_id}")
def update_asset(
    asset_id: str,
    payload: AssetUpdateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Asset not found.")
    data = payload.model_dump(exclude_unset=True)
    if "code" in data and data["code"]:
        code = data["code"].strip()
        existing = (
            db.query(Asset)
            .filter(func.upper(Asset.code) == code.upper(), Asset.id != asset_id)
            .first()
        )
        if existing:
            raise HTTPException(status_code=400, detail=f'Asset code "{code}" already exists.')
        asset.code = code
        data.pop("code")
    mapping = {
        "departmentId": "department_id",
        "buildingId": "building_id",
        "roomId": "room_id",
        "purchaseDate": "purchase_date",
        "warrantyTill": "warranty_till",
    }
    for key, value in data.items():
        setattr(asset, mapping.get(key, key), value)
    db.commit()
    db.refresh(asset)
    return _serialize(db, asset)


@router.delete("/{asset_id}")
def delete_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Asset not found.")
    db.delete(asset)
    db.commit()
    return {"success": True}
