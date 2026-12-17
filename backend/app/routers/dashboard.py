from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Asset, Complaint, Department, User
from ..serializers import complaint_to_json

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

STATUS_ORDER = ["SUBMITTED", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REOPENED"]
PRIORITY_ORDER = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def _count(items: list[Complaint], status: str) -> int:
    return sum(1 for c in items if c.status == status)


def _group(items: list[Complaint], field: str) -> list[dict]:
    counts: dict[str, int] = {}
    for c in items:
        name = getattr(c, field, None) or "—"
        counts[name] = counts.get(name, 0) + 1
    return [{"name": name, "value": value} for name, value in counts.items()]


def _status_series(items: list[Complaint]) -> list[dict]:
    counts = {s: _count(items, s) for s in STATUS_ORDER}
    return [{"name": s, "value": counts[s]} for s in STATUS_ORDER]


def _priority_series(items: list[Complaint]) -> list[dict]:
    counts = {p: sum(1 for c in items if c.priority == p) for p in PRIORITY_ORDER}
    return [{"name": p, "value": counts[p]} for p in PRIORITY_ORDER]


def _monthly_series(items: list[Complaint]) -> list[dict]:
    buckets: dict[str, int] = {}
    for c in items:
        created = (c.created_at or "")[:7]
        if len(created) == 7 and created[4] == "-":
            buckets[created] = buckets.get(created, 0) + 1
    keys = sorted(buckets.keys())[-8:]
    return [
        {
            "name": f"{MONTH_LABELS[int(k[5:7]) - 1]} {k[2:4]}",
            "value": buckets[k],
        }
        for k in keys
    ]


def _by_created_desc(items: list[Complaint]) -> list[Complaint]:
    return sorted(items, key=lambda c: (c.created_at or ""), reverse=True)


def _by_updated_desc(items: list[Complaint]) -> list[Complaint]:
    return sorted(items, key=lambda c: (c.updated_at or ""), reverse=True)


@router.get("/user")
def user_dashboard(
    userId: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    target_id = user.id if user.role == "USER" else (userId or user.id)
    items = (
        db.query(Complaint)
        .filter(Complaint.user_id == target_id)
        .order_by(Complaint.id)
        .all()
    )
    return {
        "total": len(items),
        "submitted": _count(items, "SUBMITTED"),
        "inProgress": _count(items, "IN_PROGRESS") + _count(items, "ASSIGNED"),
        "resolved": _count(items, "RESOLVED"),
        "closed": _count(items, "CLOSED"),
        "chart": _status_series(items),
        "recent": [complaint_to_json(c) for c in _by_created_desc(items)[:6]],
    }


@router.get("/manager")
def manager_dashboard(
    departmentId: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(Complaint)
    if departmentId:
        query = query.filter(Complaint.department_id == departmentId)
    items = query.order_by(Complaint.id).all()
    return {
        "total": len(items),
        "pending": _count(items, "SUBMITTED"),
        "assigned": _count(items, "ASSIGNED"),
        "inProgress": _count(items, "IN_PROGRESS"),
        "resolved": _count(items, "RESOLVED"),
        "closed": _count(items, "CLOSED"),
        "byStatus": _status_series(items),
        "byPriority": _priority_series(items),
        "byCategory": _group(items, "category"),
        "byBuilding": _group(items, "building"),
    }


@router.get("/technician")
def technician_dashboard(
    technicianId: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    target_id = technicianId or user.id
    if user.role == "TECHNICIAN":
        target_id = user.id
    items = (
        db.query(Complaint)
        .filter(Complaint.technician_id == target_id)
        .order_by(Complaint.id)
        .all()
    )
    return {
        "total": len(items),
        "new": _count(items, "ASSIGNED"),
        "inProgress": _count(items, "IN_PROGRESS"),
        "resolved": _count(items, "RESOLVED") + _count(items, "CLOSED"),
        "recent": [complaint_to_json(c) for c in _by_updated_desc(items)[:8]],
    }


@router.get("/admin")
def admin_dashboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    items = db.query(Complaint).order_by(Complaint.id).all()
    return {
        "totalUsers": db.query(User).count(),
        "totalDepartments": db.query(Department).count(),
        "totalAssets": db.query(Asset).count(),
        "totalComplaints": len(items),
        "pendingComplaints": _count(items, "SUBMITTED") + _count(items, "ASSIGNED"),
        "resolvedComplaints": _count(items, "RESOLVED") + _count(items, "CLOSED"),
        "byDepartment": _group(items, "department"),
        "byBuilding": _group(items, "building"),
        "byCategory": _group(items, "category"),
        "byStatus": _status_series(items),
        "monthly": _monthly_series(items),
    }
