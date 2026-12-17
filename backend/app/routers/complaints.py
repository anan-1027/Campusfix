from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session
from urllib.parse import quote

from ..config import get_settings
from ..database import get_db
from ..deps import get_current_user, require_roles
from ..ids import now_iso
from ..models import Asset, Complaint, ComplaintComment, ComplaintHistory, User
from ..schemas import (
    AssignRequest,
    CommentRequest,
    ComplaintCreateRequest,
    ConfirmRequest,
    EmailSendRequest,
    StatusUpdateRequest,
)
from ..serializers import complaint_to_json

router = APIRouter(prefix="/complaints", tags=["complaints"])


def _next_id(db: Session) -> str:
    max_n = 0
    for (value,) in db.query(Complaint.id).all():
        if value and value.startswith("CMP-") and value[4:].isdigit():
            max_n = max(max_n, int(value[4:]))
    return f"CMP-{str(max_n + 1).zfill(5)}"


def _get_scoped(db: Session, complaint_id: str, user: User) -> Complaint:
    complaint = db.get(Complaint, complaint_id)
    if complaint is None:
        raise HTTPException(status_code=404, detail=f"Complaint {complaint_id} not found.")
    if user.role == "USER" and complaint.user_id != user.id:
        raise HTTPException(status_code=404, detail=f"Complaint {complaint_id} not found.")
    return complaint


@router.get("")
def list_complaints(
    userId: str | None = None,
    departmentId: str | None = None,
    technicianId: str | None = None,
    status: str | None = None,
    priority: str | None = None,
    category: str | None = None,
    building: str | None = None,
    assetId: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(Complaint)

    # Students only ever see their own complaints.
    if user.role == "USER":
        query = query.filter(Complaint.user_id == user.id)
    elif userId:
        query = query.filter(Complaint.user_id == userId)

    if departmentId:
        query = query.filter(Complaint.department_id == departmentId)
    if technicianId:
        query = query.filter(Complaint.technician_id == technicianId)
    if assetId:
        query = query.filter(Complaint.asset_id == assetId)
    if category:
        query = query.filter(Complaint.category == category)
    if building:
        query = query.filter(Complaint.building == building)
    if status:
        values = [s.strip() for s in status.split(",") if s.strip()]
        if values:
            query = query.filter(Complaint.status.in_(values))
    if priority:
        values = [p.strip() for p in priority.split(",") if p.strip()]
        if values:
            query = query.filter(Complaint.priority.in_(values))

    items = query.order_by(Complaint.created_at.desc(), Complaint.id.desc()).all()

    if search:
        needle = search.lower()

        def matches(c: Complaint) -> bool:
            fields = (c.id, c.title, c.asset, c.asset_code, c.room, c.building, c.user_name)
            return any(needle in str(v).lower() for v in fields if v)

        items = [c for c in items if matches(c)]

    return [complaint_to_json(c) for c in items]


@router.get("/{complaint_id}")
def get_complaint(
    complaint_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return complaint_to_json(_get_scoped(db, complaint_id, user))


@router.post("", status_code=201)
def create_complaint(
    payload: ComplaintCreateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    data = payload.model_dump()

    # Enrich from the asset registry when the code matches a known asset.
    if data.get("assetCode") and data["assetCode"] != "N/A":
        asset = (
            db.query(Asset)
            .filter(Asset.code == data["assetCode"].strip().upper())
            .first()
        )
        if asset:
            data["assetId"] = data.get("assetId") or asset.id
            data["buildingId"] = data.get("buildingId") or asset.building_id
            data["building"] = data.get("building") or asset.building
            data["room"] = data.get("room") or asset.room
            data["departmentId"] = data.get("departmentId") or asset.department_id
            data["department"] = data.get("department") or asset.department
            if not data.get("asset"):
                data["asset"] = asset.name

    now = now_iso()
    complaint = Complaint(
        id=_next_id(db),
        asset_id=data.get("assetId"),
        asset=data.get("asset"),
        asset_code=data.get("assetCode"),
        building_id=data.get("buildingId"),
        building=data.get("building"),
        room=data.get("room"),
        department_id=data.get("departmentId"),
        department=data.get("department"),
        category=data.get("category"),
        title=data.get("title"),
        description=data.get("description"),
        priority=data.get("priority") or "MEDIUM",
        status="SUBMITTED",
        user_id=user.id,
        user_name=user.name,
        user_email=user.email,
        user_type=user.user_type,
        image=data.get("image"),
        created_at=now,
        updated_at=now,
    )
    complaint.history.append(
        ComplaintHistory(status="SUBMITTED", at=now, by=user.name, note="Complaint submitted.")
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)
    return complaint_to_json(complaint)


@router.post("/{complaint_id}/assign")
def assign_complaint(
    complaint_id: str,
    payload: AssignRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("MANAGER", "ADMIN")),
):
    complaint = _get_scoped(db, complaint_id, user)
    technician = db.get(User, payload.technicianId)
    if technician is None:
        raise HTTPException(status_code=400, detail="Selected technician does not exist.")
    if technician.status != "ACTIVE":
        raise HTTPException(status_code=400, detail="Selected technician is not active.")

    now = now_iso()
    complaint.technician_id = technician.id
    complaint.technician_name = payload.technicianName or technician.name
    complaint.status = "ASSIGNED"
    if payload.priority:
        complaint.priority = payload.priority
    complaint.updated_at = now
    complaint.history.append(
        ComplaintHistory(
            status="ASSIGNED",
            at=now,
            by=user.name,
            note=f"Assigned to {complaint.technician_name}.",
        )
    )
    db.commit()
    db.refresh(complaint)
    return complaint_to_json(complaint)


@router.post("/{complaint_id}/status")
def update_status(
    complaint_id: str,
    payload: StatusUpdateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TECHNICIAN", "MANAGER", "ADMIN")),
):
    complaint = _get_scoped(db, complaint_id, user)
    now = now_iso()
    complaint.status = payload.status
    if payload.notes:
        complaint.repair_notes = payload.notes
    if payload.repairImage:
        complaint.repair_image = payload.repairImage
    complaint.updated_at = now
    complaint.history.append(
        ComplaintHistory(
            status=payload.status,
            at=now,
            by=user.name,
            note=payload.notes or f"Status changed to {payload.status}.",
        )
    )
    db.commit()
    db.refresh(complaint)
    return complaint_to_json(complaint)


@router.post("/{complaint_id}/confirm")
def confirm_resolution(
    complaint_id: str,
    payload: ConfirmRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    complaint = _get_scoped(db, complaint_id, user)
    is_owner = complaint.user_id == user.id
    if not is_owner and user.role not in ("ADMIN", "MANAGER"):
        raise HTTPException(status_code=403, detail="Only the reporter can confirm the resolution.")

    now = now_iso()
    complaint.status = "CLOSED" if payload.confirmed else "REOPENED"
    complaint.updated_at = now
    complaint.history.append(
        ComplaintHistory(
            status=complaint.status,
            at=now,
            by=user.name,
            note="User confirmed the resolution."
            if payload.confirmed
            else "User reopened the complaint.",
        )
    )
    db.commit()
    db.refresh(complaint)
    return complaint_to_json(complaint)


@router.post("/{complaint_id}/comments", status_code=201)
def add_comment(
    complaint_id: str,
    payload: CommentRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    complaint = _get_scoped(db, complaint_id, user)
    seq = len(complaint.comments) + 1
    comment = ComplaintComment(
        seq=seq,
        complaint_id=complaint.id,
        author=user.name,
        role=user.role,
        text=payload.text,
        at=now_iso(),
    )
    complaint.updated_at = now_iso()
    db.add(comment)
    db.commit()
    db.refresh(complaint)
    return complaint_to_json(complaint)


# ---------------------------------------------------------------------------
# Classroom email: auto-generated draft to the floor in-charge + send fallback
# ---------------------------------------------------------------------------

FLOOR_INCHARGE_EMAILS = {
    "1": "incharge1@campusfix.local",
    "2": "incharge2@campusfix.local",
    "3": "incharge3@campusfix.local",
}


def _floor_of(room: str | None) -> str:
    parts = (room or "").split("-")
    if len(parts) == 2 and parts[1]:
        return parts[1][0]
    return ""


def _build_email(db: Session, complaint: Complaint) -> dict:
    floor = _floor_of(complaint.room)
    incharge_email = FLOOR_INCHARGE_EMAILS.get(floor, "manager@campusfix.local")
    incharge = db.query(User).filter(User.email == incharge_email).first()
    if incharge is None or incharge.status != "ACTIVE":
        incharge = db.query(User).filter(User.email == "manager@campusfix.local").first()
    to_email = incharge.email if incharge else incharge_email
    to_name = incharge.name if incharge else "Facility In-Charge"

    recipients = [
        {"name": to_name, "email": to_email, "label": f"Floor {floor or '?'} in-charge"},
        {"name": "Rahul Verma", "email": "manager@campusfix.local", "label": "Facility manager"},
    ]

    subject = (
        f"[CampusFix] {complaint.category or 'Classroom'} complaint {complaint.id} "
        f"- {complaint.room} (Floor {floor or '-'})"
    )
    body = (
        f"Dear {to_name},\n\n"
        f"A classroom complaint requires your attention.\n\n"
        f"Complaint ID : {complaint.id}\n"
        f"Classroom    : {complaint.room} (Floor {floor or '-'})\n"
        f"Asset        : {complaint.asset or '-'} [{complaint.asset_code or 'N/A'}]\n"
        f"Category     : {complaint.category or '-'}\n"
        f"Priority     : {complaint.priority}\n"
        f"Status       : {complaint.status}\n"
        f"Reported by  : {complaint.user_name or '-'} <{complaint.user_email or '-'}>\n"
        f"Reported at  : {complaint.created_at or '-'}\n\n"
        f"Issue: {complaint.title}\n"
        f"{complaint.description or ''}\n\n"
        f"Please arrange the repair at the earliest.\n\n"
        f"-- Auto-generated by CampusFix"
    )
    return {"to": to_email, "subject": subject, "body": body, "recipients": recipients}


@router.get("/{complaint_id}/email/draft")
def email_draft(
    complaint_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    complaint = _get_scoped(db, complaint_id, user)
    return _build_email(db, complaint)


@router.post("/{complaint_id}/email/send")
def email_send(
    complaint_id: str,
    payload: EmailSendRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    complaint = _get_scoped(db, complaint_id, user)
    settings = get_settings()
    mode = "mailto"

    if settings.email_provider == "ses":
        try:
            import boto3  # optional dependency, only needed for SES

            client = boto3.client("ses", region_name=settings.aws_region)
            client.send_email(
                Source="campusfix@localhost",
                Destination={"ToAddresses": [payload.to]},
                Message={
                    "Subject": {"Data": payload.subject},
                    "Body": {"Text": {"Data": payload.body}},
                },
            )
            mode = "ses"
        except Exception:  # noqa: BLE001 - fall back to the user's mail client
            mode = "mailto"

    mailto = f"mailto:{payload.to}?subject={quote(payload.subject)}&body={quote(payload.body)}"
    return {"mode": mode, "sent": mode == "ses", "mailto": mailto, "by": user.email}
