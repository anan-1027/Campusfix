"""Seed the database from seed_data.json (exported from the frontend mock data).

Usage:
    python -m app.seed           # seed only when empty
    python -m app.seed --reset   # wipe all tables and re-seed
"""

import json
import sys
from pathlib import Path

from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine
from .models import (
    Asset,
    Building,
    Complaint,
    ComplaintComment,
    ComplaintHistory,
    Department,
    Notification,
    Room,
    User,
)
from .security import hash_password

SEED_FILE = Path(__file__).resolve().parent.parent / "seed_data.json"

DEFAULT_PASSWORD = "campus123"


def load_seed() -> dict:
    with open(SEED_FILE, encoding="utf-8") as fh:
        return json.load(fh)


def _password_for(email: str, demo_accounts: list[dict]) -> str:
    for acc in demo_accounts:
        if acc.get("email", "").lower() == email.lower():
            return acc.get("password") or DEFAULT_PASSWORD
    return DEFAULT_PASSWORD


def reset_db() -> None:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def seed(db: Session, data: dict) -> None:
    demo_accounts = data.get("demoAccounts", [])

    for u in data.get("users", []):
        db.add(
            User(
                id=u["id"],
                name=u["name"],
                email=u["email"],
                password_hash=hash_password(_password_for(u["email"], demo_accounts)),
                role=u.get("role") or "USER",
                user_type=u.get("userType") or "STUDENT",
                department=u.get("department"),
                department_id=u.get("departmentId"),
                status=u.get("status") or "ACTIVE",
                phone=u.get("phone"),
                created_at=u.get("createdAt"),
                last_active=u.get("lastActive"),
            )
        )

    for d in data.get("departments", []):
        db.add(
            Department(
                id=d["id"],
                name=d["name"],
                code=d.get("code"),
                description=d.get("description"),
                status=d.get("status") or "ACTIVE",
                created_at=d.get("createdAt"),
            )
        )

    for b in data.get("buildings", []):
        db.add(
            Building(
                id=b["id"],
                name=b["name"],
                code=b.get("code"),
                description=b.get("description"),
                status=b.get("status") or "ACTIVE",
                created_at=b.get("createdAt"),
            )
        )

    for r in data.get("rooms", []):
        db.add(
            Room(
                id=r["id"],
                number=r.get("number") or "",
                floor=r.get("floor"),
                type=r.get("type"),
                building_id=r.get("buildingId") or "",
                building=r.get("building"),
                status=r.get("status") or "ACTIVE",
            )
        )

    for a in data.get("assets", []):
        db.add(
            Asset(
                id=a["id"],
                code=a["code"],
                name=a["name"],
                category=a.get("category"),
                department_id=a.get("departmentId"),
                department=a.get("department"),
                building_id=a.get("buildingId"),
                building=a.get("building"),
                room=a.get("room"),
                room_id=a.get("roomId"),
                description=a.get("description"),
                status=a.get("status") or "ACTIVE",
                purchase_date=a.get("purchaseDate"),
                warranty_till=a.get("warrantyTill"),
                created_at=a.get("createdAt"),
            )
        )

    for c in data.get("complaints", []):
        user = c.get("user") or {}
        tech = c.get("assignedTechnician") or {}
        complaint = Complaint(
            id=c["id"],
            asset_id=c.get("assetId"),
            asset=c.get("asset"),
            asset_code=c.get("assetCode"),
            building_id=c.get("buildingId"),
            building=c.get("building"),
            room=c.get("room"),
            department_id=c.get("departmentId"),
            department=c.get("department"),
            category=c.get("category"),
            title=c.get("title") or "",
            description=c.get("description"),
            priority=c.get("priority") or "MEDIUM",
            status=c.get("status") or "SUBMITTED",
            user_id=user.get("id"),
            user_name=user.get("name"),
            user_email=user.get("email"),
            user_type=user.get("userType"),
            technician_id=tech.get("id"),
            technician_name=tech.get("name"),
            image=c.get("image"),
            repair_image=c.get("repairImage"),
            repair_notes=c.get("repairNotes"),
            created_at=c.get("createdAt") or "",
            updated_at=c.get("updatedAt") or c.get("createdAt") or "",
        )
        for i, comment in enumerate(c.get("comments", []), start=1):
            complaint.comments.append(
                ComplaintComment(
                    seq=comment.get("id", i),
                    author=comment.get("author") or "",
                    role=comment.get("role"),
                    text=comment.get("text") or "",
                    at=comment.get("at") or "",
                )
            )
        for entry in c.get("history", []):
            complaint.history.append(
                ComplaintHistory(
                    status=entry.get("status") or "",
                    at=entry.get("at") or "",
                    by=entry.get("by"),
                    note=entry.get("note"),
                )
            )
        db.add(complaint)

    for n in data.get("notifications", []):
        db.add(
            Notification(
                id=n["id"],
                type=n.get("type"),
                title=n.get("title") or "",
                message=n.get("message"),
                time=n.get("time"),
                read=bool(n.get("read")),
                link=n.get("link"),
                roles_json=json.dumps(n.get("roles") or []),
            )
        )

    db.commit()


def run(reset: bool = False) -> None:
    if reset:
        reset_db()
    else:
        Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        existing = db.query(User).count()
        if existing and not reset:
            print(f"Database already has {existing} users — skipping seed.")
            return
        seed(db, load_seed())
        print(
            "Seed complete: "
            f"{db.query(User).count()} users, "
            f"{db.query(Complaint).count()} complaints, "
            f"{db.query(Asset).count()} assets."
        )
    finally:
        db.close()


if __name__ == "__main__":
    run(reset="--reset" in sys.argv)
