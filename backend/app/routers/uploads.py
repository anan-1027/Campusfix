"""Image uploads: Amazon S3 when S3_BUCKET is configured, local disk otherwise."""

import base64
import re
import uuid
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.staticfiles import StaticFiles

from ..config import get_settings
from ..schemas import UploadRequest

router = APIRouter(tags=["uploads"])

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

_DATA_URL = re.compile(r"^data:(image/[a-zA-Z0-9.+-]+);base64,(.+)$", re.S)
_MAX_BYTES = 5 * 1024 * 1024


def _decode(data_url: str) -> tuple[str, bytes]:
    m = _DATA_URL.match(data_url.strip())
    if not m:
        raise HTTPException(status_code=422, detail="Expected an image data URL (data:image/...;base64,...).")
    content_type, b64 = m.group(1), m.group(2)
    try:
        data = base64.b64decode(b64)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=422, detail="Invalid base64 image data.") from exc
    if len(data) > _MAX_BYTES:
        raise HTTPException(status_code=413, detail="Image too large (5 MB max).")
    return content_type, data


def _to_s3(content_type: str, data: bytes, settings) -> str:
    import boto3  # optional dependency, only needed when S3_BUCKET is set

    key = f"uploads/{uuid.uuid4().hex}.{content_type.split('/')[-1].split('+')[0]}"
    s3 = boto3.client("s3", region_name=settings.aws_region)
    s3.put_object(Bucket=settings.s3_bucket, Key=key, Body=data, ContentType=content_type)
    return s3.generate_presigned_url(
        "get_object", Params={"Bucket": settings.s3_bucket, "Key": key}, ExpiresIn=7 * 24 * 3600
    )


@router.post("/upload")
def upload_image(payload: UploadRequest):
    settings = get_settings()
    content_type, data = _decode(payload.dataUrl)

    if settings.s3_bucket:
        try:
            url = _to_s3(content_type, data, settings)
            return {"url": url, "storage": "s3"}
        except Exception:  # noqa: BLE001 - fall back to local storage
            pass

    ext = content_type.split("/")[-1].split("+")[0]
    name = f"{uuid.uuid4().hex}.{ext}"
    (UPLOAD_DIR / name).write_bytes(data)
    return {"url": f"/uploads/{name}", "storage": "local"}


def mount_uploads(app) -> None:
    app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
