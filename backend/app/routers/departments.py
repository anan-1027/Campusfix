from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_roles
from ..ids import now_iso
from ..models import Complaint, Department, User
from ..schemas import DepartmentCreateRequest, DepartmentUpdateRequest
from ..serializers import department_to_json

router = APIRouter(prefix="/departments", tags=["departments"])


def _counts(db: Session, dept: Department) -> tuple[int, int]:
    technicians = (
        db.query(User)
        .filter(User.department_id == dept.id, User.role == "TECHNICIAN", User.status == "ACTIVE")
        .count()
    )
    complaints = db.query(Complaint).filter(Complaint.department_id == dept.id).count()
    return technicians, complaints


def _serialize(db: Session, dept: Department) -> dict:
    technicians, complaints = _counts(db, dept)
    return department_to_json(dept, technicians, complaints)


@router.get("")
def list_departments(
    status: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Department)
    if status:
        query = query.filter(Department.status == status)
    items = query.order_by(Department.id).all()
    if search:
        needle = search.lower()
        items = [
            d
            for d in items
            if any(needle in str(v or "").lower() for v in (d.name, d.code, d.description))
        ]
    return [_serialize(db, d) for d in items]


@router.post("", status_code=201)
def create_department(
    payload: DepartmentCreateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    max_n = 0
    for (value,) in db.query(Department.id).all():
        if value and value.startswith("DEP-") and value[4:].isdigit():
            max_n = max(max_n, int(value[4:]))
    dept = Department(
        id=f"DEP-{str(max_n + 1).zfill(3)}",
        name=payload.name.strip(),
        code=payload.code,
        description=payload.description,
        status=payload.status or "ACTIVE",
        created_at=now_iso()[:10],
    )
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return _serialize(db, dept)


@router.put("/{dept_id}")
def update_department(
    dept_id: str,
    payload: DepartmentUpdateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    dept = db.get(Department, dept_id)
    if dept is None:
        raise HTTPException(status_code=404, detail="Department not found.")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(dept, key, value)
    db.commit()
    db.refresh(dept)
    return _serialize(db, dept)


@router.delete("/{dept_id}")
def delete_department(
    dept_id: str,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    dept = db.get(Department, dept_id)
    if dept is None:
        raise HTTPException(status_code=404, detail="Department not found.")
    db.delete(dept)
    db.commit()
    return {"success": True}
