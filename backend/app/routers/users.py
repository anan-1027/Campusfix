from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_roles
from ..models import User
from ..schemas import UserCreateRequest, UserUpdateRequest
from ..security import hash_password
from ..serializers import user_to_json

router = APIRouter(prefix="/users", tags=["users"])


@router.get("")
def list_users(
    role: str | None = None,
    department: str | None = None,
    departmentId: str | None = None,
    status: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN", "MANAGER")),
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    if department:
        query = query.filter(User.department == department)
    if departmentId:
        query = query.filter(User.department_id == departmentId)
    if status:
        query = query.filter(User.status == status)
    users = query.order_by(User.id).all()
    if search:
        needle = search.lower()
        users = [
            u
            for u in users
            if any(
                needle in str(v).lower()
                for v in (u.name, u.email, u.department, u.id)
                if v
            )
        ]
    return [user_to_json(u) for u in users]


@router.post("", status_code=201)
def create_user(
    payload: UserCreateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email.ilike(email)).first():
        raise HTTPException(status_code=400, detail="An account with that email already exists.")
    from datetime import datetime

    max_n = 0
    for (value,) in db.query(User.id).all():
        if value and value.startswith("USR-") and value[4:].isdigit():
            max_n = max(max_n, int(value[4:]))
    user = User(
        id=f"USR-{str(max_n + 1).zfill(5)}",
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password or "campus123"),
        role=payload.role or "USER",
        user_type=payload.userType or "STUDENT",
        department=payload.department,
        department_id=payload.departmentId,
        status=payload.status or "ACTIVE",
        phone=payload.phone,
        created_at=datetime.now().strftime("%Y-%m-%d"),
        last_active=None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user_to_json(user)


@router.put("/{user_id}")
def update_user(
    user_id: str,
    payload: UserUpdateRequest,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    data = payload.model_dump(exclude_unset=True)
    if "email" in data and data["email"]:
        email = data["email"].strip().lower()
        existing = db.query(User).filter(User.email.ilike(email), User.id != user_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="An account with that email already exists.")
        user.email = email
        data.pop("email")
    if data.get("password"):
        user.password_hash = hash_password(data.pop("password"))
    for key, value in data.items():
        if key == "userType":
            user.user_type = value
        elif key == "departmentId":
            user.department_id = value
        elif key == "name":
            user.name = (value or "").strip() or user.name
        else:
            setattr(user, key, value)
    db.commit()
    db.refresh(user)
    return user_to_json(user)


@router.post("/{user_id}/toggle-status")
def toggle_status(
    user_id: str,
    db: Session = Depends(get_db),
    _=Depends(require_roles("ADMIN")),
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    user.status = "INACTIVE" if user.status == "ACTIVE" else "ACTIVE"
    db.commit()
    db.refresh(user)
    return user_to_json(user)
