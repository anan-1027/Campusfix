import secrets
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..ids import now_iso
from ..models import PasswordReset, User
from ..schemas import ForgotPasswordRequest, LoginRequest, RegisterRequest, ResetPasswordRequest
from ..security import create_access_token, hash_password, verify_password
from ..serializers import user_to_json

router = APIRouter(prefix="/auth", tags=["auth"])


def _session(user: User) -> dict:
    return {"token": create_access_token(user.id, user.role), "user": user_to_json(user)}


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email.ilike(email)).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if user.status != "ACTIVE":
        raise HTTPException(status_code=403, detail="This account is inactive.")
    return _session(user)


@router.post("/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email.ilike(email)).first():
        raise HTTPException(status_code=400, detail="An account with that email already exists.")

    user = User(
        id=_next_user_id(db),
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role="USER",
        user_type=payload.userType or "STUDENT",
        department=payload.department,
        department_id=None,
        status="ACTIVE",
        phone=payload.phone,
        created_at=datetime.now().strftime("%Y-%m-%d"),
        last_active=None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _session(user)


def _next_user_id(db: Session) -> str:
    max_n = 0
    for (value,) in db.query(User.id).all():
        if value and value.startswith("USR-") and value[4:].isdigit():
            max_n = max(max_n, int(value[4:]))
    return f"USR-{str(max_n + 1).zfill(5)}"


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email.ilike(email)).first()
    if user is not None:
        token = secrets.token_hex(24)
        db.add(
            PasswordReset(token=token, user_id=user.id, created_at=now_iso(), used=False)
        )
        db.commit()
        # No mailer in local/cloud-demo mode — plumb an email provider (SES) here.
        print(f"[CampusFix] Password reset token for {email}: {token}")
    return {"message": f"Password reset instructions were sent to {email}."}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    record = (
        db.query(PasswordReset)
        .filter(PasswordReset.token == payload.token, PasswordReset.used.is_(False))
        .first()
    )
    if record is None:
        raise HTTPException(status_code=400, detail="Invalid or expired reset link.")
    user = db.get(User, record.user_id)
    if user is None:
        raise HTTPException(status_code=400, detail="Invalid or expired reset link.")
    user.password_hash = hash_password(payload.password)
    record.used = True
    db.commit()
    return {"message": "Password updated. You can now sign in."}


@router.get("/me")
def me(user: User = Depends(get_current_user)):
    return user_to_json(user)
