import os
import tempfile

# Point the app at a throwaway database BEFORE importing it.
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.gettempdir()}\\campusfix_test.db"
os.environ["SEED_ON_STARTUP"] = "true"
os.environ["JWT_SECRET"] = "test-secret-please-change-0123456789abcdef"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.seed import load_seed, seed


@pytest.fixture(scope="session", autouse=True)
def setup_db():
    if os.path.exists(os.environ["DATABASE_URL"].replace("sqlite:///", "")):
        os.remove(os.environ["DATABASE_URL"].replace("sqlite:///",""))
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed(db, load_seed())
    db.close()
    yield


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def login(client, email, password):
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    body = res.json()
    return {"Authorization": f"Bearer {body['token']}"}


ADMIN = ("admin@campusfix.local", "admin123")
MANAGER = ("manager@campusfix.local", "manager123")
TECH = ("technician@campusfix.local", "tech123")
STUDENT = ("student@campusfix.local", "student123")


class TestAuth:
    def test_login_ok(self, client):
        res = client.post("/api/auth/login", json={"email": ADMIN[0], "password": ADMIN[1]})
        assert res.status_code == 200
        body = res.json()
        assert body["token"]
        assert body["user"]["role"] == "ADMIN"
        assert body["user"]["email"] == ADMIN[0]

    def test_login_wrong_password(self, client):
        res = client.post("/api/auth/login", json={"email": ADMIN[0], "password": "wrong"})
        assert res.status_code == 401

    def test_login_unknown_email(self, client):
        res = client.post("/api/auth/login", json={"email": "nobody@x.com", "password": "x"})
        assert res.status_code == 401

    def test_register_and_me(self, client):
        res = client.post(
            "/api/auth/register",
            json={
                "name": "Test Student",
                "email": "test.student@campusfix.local",
                "password": "secret123",
                "userType": "STUDENT",
                "department": "IT Department",
            },
        )
        assert res.status_code == 200, res.text
        headers = {"Authorization": f"Bearer {res.json()['token']}"}
        me = client.get("/api/auth/me", headers=headers)
        assert me.status_code == 200
        assert me.json()["role"] == "USER"

    def test_register_duplicate_email(self, client):
        res = client.post(
            "/api/auth/register",
            json={"name": "Dup", "email": ADMIN[0], "password": "x12345"},
        )
        assert res.status_code == 400

    def test_forgot_and_reset_password(self, client):
        res = client.post("/api/auth/forgot-password", json={"email": ADMIN[0]})
        assert res.status_code == 200

        from app.models import PasswordReset
        from app.database import SessionLocal

        db = SessionLocal()
        record = (
            db.query(PasswordReset)
            .filter(PasswordReset.user_id == "USR-00001", PasswordReset.used.is_(False))
            .order_by(PasswordReset.id.desc())
            .first()
        )
        token = record.token
        db.close()

        res = client.post("/api/auth/reset-password", json={"token": token, "password": "newpass123"})
        assert res.status_code == 200
        # login with the new password
        res = client.post("/api/auth/login", json={"email": ADMIN[0], "password": "newpass123"})
        assert res.status_code == 200
        # restore demo password for other tests
        from app.models import User
        from app.security import hash_password

        db = SessionLocal()
        user = db.get(User, "USR-00001")
        user.password_hash = hash_password(ADMIN[1])
        db.commit()
        db.close()

    def test_unauthenticated_rejected(self, client):
        assert client.get("/api/complaints").status_code == 401
        assert client.get("/api/users").status_code == 401


class TestRBAC:
    def test_student_cannot_list_users(self, client):
        headers = login(client, *STUDENT)
        assert client.get("/api/users", headers=headers).status_code == 403

    def test_student_cannot_create_user(self, client):
        headers = login(client, *STUDENT)
        res = client.post(
            "/api/users",
            headers=headers,
            json={"name": "X", "email": "x@y.com", "role": "ADMIN"},
        )
        assert res.status_code == 403

    def test_student_sees_only_own_complaints(self, client):
        headers = login(client, *STUDENT)
        items = client.get("/api/complaints", headers=headers).json()
        assert len(items) > 0
        assert all(c["user"]["id"] == "USR-00004" for c in items)

    def test_student_cannot_fetch_others_complaint(self, client):
        headers = login(client, *STUDENT)
        assert client.get("/api/complaints/CMP-00002", headers=headers).status_code == 404

    def test_student_cannot_assign(self, client):
        headers = login(client, *STUDENT)
        res = client.post(
            "/api/complaints/CMP-00001/assign",
            headers=headers,
            json={"technicianId": "USR-00003"},
        )
        assert res.status_code == 403


class TestComplaintLifecycle:
    def test_full_lifecycle(self, client):
        student = login(client, *STUDENT)

        # 1. student creates
        res = client.post(
            "/api/complaints",
            headers=student,
            json={
                "asset": "Projector",
                "assetCode": "PROJ-CC101",
                "building": "CC Block",
                "room": "CC-101",
                "department": "Facilities",
                "category": "Projector",
                "title": "Lamp flickers during classes",
                "description": "Flickers every few minutes.",
                "priority": "HIGH",
            },
        )
        assert res.status_code == 201, res.text
        complaint = res.json()
        cid = complaint["id"]
        assert complaint["status"] == "SUBMITTED"
        assert complaint["user"]["id"] == "USR-00004"
        # enriched from the asset registry
        assert complaint["assetId"] == "AST-005"
        assert complaint["buildingId"] == "BLD-001"
        assert complaint["history"][0]["status"] == "SUBMITTED"

        # 2. manager assigns
        manager = login(client, *MANAGER)
        res = client.post(
            f"/api/complaints/{cid}/assign",
            headers=manager,
            json={"technicianId": "USR-00003", "technicianName": "Amit Patel", "priority": "HIGH"},
        )
        assert res.status_code == 200, res.text
        assert res.json()["status"] == "ASSIGNED"
        assert res.json()["assignedTechnician"]["id"] == "USR-00003"

        # 3. technician updates status
        tech = login(client, *TECH)
        res = client.post(
            f"/api/complaints/{cid}/status",
            headers=tech,
            json={"status": "IN_PROGRESS", "notes": "Checking lamp."},
        )
        assert res.status_code == 200
        res = client.post(
            f"/api/complaints/{cid}/status",
            headers=tech,
            json={"status": "RESOLVED", "notes": "Lamp replaced.", "repairImage": "data:image/png;base64,x"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "RESOLVED"
        assert body["repairNotes"] == "Lamp replaced."
        assert len(body["history"]) == 4

        # 4. owner confirms
        res = client.post(f"/api/complaints/{cid}/confirm", headers=student, json={"confirmed": True})
        assert res.status_code == 200
        assert res.json()["status"] == "CLOSED"

        # 5. comment by owner
        res = client.post(
            f"/api/complaints/{cid}/comments",
            headers=student,
            json={"text": "Works now, thanks!"},
        )
        assert res.status_code == 201
        comments = res.json()["comments"]
        assert comments[-1]["text"] == "Works now, thanks!"
        assert comments[-1]["author"]

    def test_reopen(self, client):
        student = login(client, *STUDENT)
        res = client.post("/api/complaints/CMP-00009/confirm", headers=student, json={"confirmed": False})
        assert res.status_code == 200
        assert res.json()["status"] == "REOPENED"
        # put it back for other tests
        res = client.post("/api/complaints/CMP-00009/confirm", headers=student, json={"confirmed": True})
        assert res.json()["status"] == "CLOSED"

    def test_search_and_filters(self, client):
        manager = login(client, *MANAGER)
        res = client.get("/api/complaints?search=projector", headers=manager)
        assert res.status_code == 200
        assert len(res.json()) > 0
        res = client.get("/api/complaints?status=SUBMITTED,ASSIGNED", headers=manager)
        assert all(c["status"] in ("SUBMITTED", "ASSIGNED") for c in res.json())
        res = client.get("/api/complaints?building=CC Block", headers=manager)
        assert all(c["building"] == "CC Block" for c in res.json())

    def test_missing_detail_404(self, client):
        manager = login(client, *MANAGER)
        assert client.get("/api/complaints/CMP-99999", headers=manager).status_code == 404


class TestDashboards:
    def test_user_dashboard_shape(self, client):
        student = login(client, *STUDENT)
        body = client.get("/api/dashboard/user", headers=student).json()
        for key in ("total", "submitted", "inProgress", "resolved", "closed", "chart", "recent"):
            assert key in body
        assert len(body["chart"]) == 6

    def test_manager_dashboard_shape(self, client):
        manager = login(client, *MANAGER)
        body = client.get("/api/dashboard/manager", headers=manager).json()
        for key in ("total", "pending", "assigned", "inProgress", "byStatus", "byPriority", "byCategory"):
            assert key in body
        assert len(body["byPriority"]) == 4

    def test_technician_dashboard_shape(self, client):
        tech = login(client, *TECH)
        body = client.get("/api/dashboard/technician", headers=tech).json()
        for key in ("total", "new", "inProgress", "resolved", "recent"):
            assert key in body
        assert body["total"] > 0

    def test_admin_dashboard_shape(self, client):
        admin = login(client, *ADMIN)
        body = client.get("/api/dashboard/admin", headers=admin).json()
        for key in (
            "totalUsers",
            "totalDepartments",
            "totalAssets",
            "totalComplaints",
            "pendingComplaints",
            "resolvedComplaints",
            "byDepartment",
            "byBuilding",
            "byCategory",
            "byStatus",
            "monthly",
        ):
            assert key in body
        assert body["totalComplaints"] >= 28


class TestDirectory:
    def test_department_counts(self, client):
        items = client.get("/api/departments").json()
        assert len(items) == 9
        it = next(d for d in items if d["id"] == "DEP-001")
        assert it["technicians"] >= 1
        fac = next(d for d in items if d["id"] == "DEP-009")
        assert fac["complaints"] > 0

    def test_building_counts(self, client):
        items = client.get("/api/buildings").json()
        assert len(items) == 1
        c = next(b for b in items if b["id"] == "BLD-001")
        assert c["rooms"] == 9

    def test_rooms_filter(self, client):
        items = client.get("/api/rooms?buildingId=BLD-001").json()
        assert len(items) == 9
        assert all(r["buildingId"] == "BLD-001" for r in items)

    def test_asset_crud(self, client):
        admin = login(client, *ADMIN)
        res = client.post(
            "/api/assets",
            headers=admin,
            json={
                "code": "TEST-ROOM-999",
                "name": "Test Microscope",
                "category": "Other",
                "building": "A Block",
                "buildingId": "BLD-001",
                "room": "A-101",
                "department": "IT Department",
                "departmentId": "DEP-001",
            },
        )
        assert res.status_code == 201, res.text
        asset = res.json()
        assert asset["id"].startswith("AST-")

        res = client.put(
            f"/api/assets/{asset['id']}",
            headers=admin,
            json={"name": "Microscope Mk2"},
        )
        assert res.json()["name"] == "Microscope Mk2"

        res = client.delete(f"/api/assets/{asset['id']}", headers=admin)
        assert res.json()["success"] is True
        assert client.get(f"/api/assets/{asset['id']}").status_code == 404

    def test_duplicate_asset_code(self, client):
        admin = login(client, *ADMIN)
        res = client.post(
            "/api/assets",
            headers=admin,
            json={"code": "FAN-CC101-01", "name": "Dup"},
        )
        assert res.status_code == 400

    def test_user_crud(self, client):
        admin = login(client, *ADMIN)
        res = client.post(
            "/api/users",
            headers=admin,
            json={
                "name": "Temp Worker",
                "email": "temp.worker@campusfix.local",
                "role": "TECHNICIAN",
                "userType": "STAFF",
                "department": "IT Department",
                "departmentId": "DEP-001",
                "password": "temp1234",
            },
        )
        assert res.status_code == 201, res.text
        uid = res.json()["id"]

        res = client.put(f"/api/users/{uid}", headers=admin, json={"phone": "555-0100"})
        assert res.json()["phone"] == "555-0100"

        res = client.post(f"/api/users/{uid}/toggle-status", headers=admin)
        assert res.json()["status"] == "INACTIVE"

        res = client.get("/api/users?role=TECHNICIAN", headers=admin)
        assert any(u["id"] == uid for u in res.json())

    def test_notifications_by_role(self, client):
        student = login(client, *STUDENT)
        items = client.get("/api/notifications", headers=student).json()
        assert len(items) > 0
        assert all("USER" in n["roles"] for n in items)


class TestHealth:
    def test_health(self, client):
        res = client.get("/api/health")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"
