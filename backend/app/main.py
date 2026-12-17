from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import Base, SessionLocal, engine
from .routers import (
    assets,
    auth,
    buildings,
    complaints,
    dashboard,
    departments,
    notifications,
    rooms,
    uploads,
    users,
)
from .seed import load_seed, seed as seed_data

settings = get_settings()


def _bootstrap() -> None:
    Base.metadata.create_all(bind=engine)
    if not settings.seed_on_startup:
        return
    db = SessionLocal()
    try:
        from .models import User

        if db.query(User).count() == 0:
            seed_data(db, load_seed())
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _bootstrap()
    yield


app = FastAPI(
    title="CampusFix API",
    description="University complaint & maintenance management system.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for router in (
    auth.router,
    users.router,
    departments.router,
    buildings.router,
    rooms.router,
    assets.router,
    complaints.router,
    dashboard.router,
    notifications.router,
    uploads.router,
):
    app.include_router(router, prefix="/api")

uploads.mount_uploads(app)


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok", "app": settings.app_name, "environment": settings.environment}
