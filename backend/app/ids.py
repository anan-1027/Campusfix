from datetime import datetime, timezone

from sqlalchemy.orm import Session


def next_numeric_id(db: Session, model, prefix: str, width: int) -> str:
    """Generate the next sequential id, e.g. USR-00017 after USR-00016."""
    max_n = 0
    for (value,) in db.query(model.id).all():
        if value and value.startswith(prefix):
            suffix = value[len(prefix):]
            if suffix.isdigit():
                n = int(suffix)
                if n > max_n:
                    max_n = n
    return f"{prefix}{str(max_n + 1).zfill(width)}"


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(tzinfo=None).isoformat(timespec="seconds")
