# Edge-case API tests against the live backend (http://localhost:8000/api).
# Run: .venv\Scripts\python.exe tools\api_edge_tests.py
import json
import sys
import urllib.error
import urllib.request

API = "http://localhost:8000/api"
passed = 0
failed = 0


def call(method, path, body=None, token=None, expect=200):
    global passed, failed
    req = urllib.request.Request(API + path, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urllib.request.urlopen(req, data=data, timeout=10) as r:
            code = r.status
            payload = json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        code = e.code
        payload = json.loads(e.read() or b"{}")
    except Exception as e:  # noqa: BLE001
        print(f"FAIL {method} {path} -> network error: {e}")
        failed += 1
        return None
    ok = code == expect
    if ok:
        passed += 1
        print(f"PASS {method} {path} -> {code}")
    else:
        failed += 1
        print(f"FAIL {method} {path} -> got {code}, want {expect} body={payload}")
    return payload


def login(email, password):
    return call("POST", "/auth/login", {"email": email, "password": password})["token"]


admin = login("admin@campusfix.local", "admin123")
manager = login("manager@campusfix.local", "manager123")
tech = login("technician@campusfix.local", "tech123")
student = login("student@campusfix.local", "student123")

# Auth failures
call("POST", "/auth/login", {"email": "admin@campusfix.local", "password": "wrong"}, expect=401)
call("POST", "/auth/login", {"email": "nobody@x.com", "password": "x"}, expect=401)
call("GET", "/auth/me", token="not-a-real-token", expect=401)
call("GET", "/complaints", expect=401)
call("GET", "/complaints", token="garbage", expect=401)

# USER can create complaints (201); RBAC denials for management endpoints
call("POST", "/complaints", {"title": "edge test complaint", "description": "created by edge tests", "category": "Fan", "priority": "LOW", "buildingId": "BLD-001", "roomId": "RM-001"}, token=student, expect=201)

# USER cannot list all users; TECHNICIAN cannot create users
call("GET", "/users", token=tech, expect=403)
call("POST", "/users", {"email": "x@x.com"}, token=tech, expect=403)
call("POST", "/users", {"email": "x@x.com"}, token=student, expect=403)
call("POST", "/complaints/CMP-00001/assign", {"technicianId": "USR-00006"}, token=student, expect=403)
call("POST", "/complaints/CMP-00001/assign", {"technicianId": "USR-00006"}, token=tech, expect=403)

# USER scoping: student cannot view someone else's complaint
call("GET", "/complaints/CMP-00003", token=student, expect=404)
# but can view own
own = call("GET", "/complaints/CMP-00001", token=student)
assert own["id"] == "CMP-00001"

# Validation errors
call("POST", "/auth/login", {"email": "admin@campusfix.local"}, expect=422)
call("POST", "/auth/register", {"email": "bad", "password": "1"}, expect=422)
call("POST", "/complaints/CMP-00001/assign", {"technicianId": "NOPE"}, token=manager, expect=400)
call("POST", "/complaints/CMP-99999/assign", {"technicianId": "USR-00006"}, token=manager, expect=404)

# Duplicate email
import random

dup_email = f"edge{random.randint(10000, 99999)}@campusfix.local"
call(
    "POST",
    "/users",
    {"email": dup_email, "password": "pass1234", "name": "Edge", "role": "USER", "userType": "STUDENT"},
    token=admin,
    expect=201,
)
call(
    "POST",
    "/users",
    {"email": dup_email, "password": "pass1234", "name": "Edge2", "role": "USER", "userType": "STUDENT"},
    token=admin,
    expect=400,
)

# Bad asset code
call("GET", "/assets/code/NOPE-999", token=admin, expect=404)

# Status transitions: assign works, double-assign ok, invalid status rejected
call("POST", "/complaints/CMP-00002/assign", {"technicianId": "USR-00006"}, token=manager)
call("POST", "/complaints/CMP-00002/status", {"status": "BOGUS"}, token=tech, expect=422)
call("POST", "/complaints/CMP-00002/status", {"status": "RESOLVED", "notes": "edge test"}, token=tech)

# Confirm by non-owner non-manager/non-admin -> 403 (technician is not owner)
call("POST", "/complaints/CMP-00002/confirm", {"confirmed": True}, token=tech, expect=403)

# Notifications + read-all for each role
for name, tok in [("admin", admin), ("manager", manager), ("tech", tech), ("student", student)]:
    call("GET", "/notifications", token=tok)
call("POST", "/notifications/read-all", {}, token=student)

# Dashboards per role return 200 with required keys
for name, tok, key in [
    ("admin", admin, "totalComplaints"),
    ("manager", manager, "pending"),
    ("technician", tech, "total"),
    ("user", student, "total"),
]:
    path = "/dashboard/" + name
    d = call("GET", path, token=tok)
    if d is not None and key not in d:
        print(f"FAIL dashboard missing key {key} for {name}")
        failed += 1

# Register self-service + login with new account
reg_email = f"newuser{random.randint(10000, 99999)}@campusfix.local"
call("POST", "/auth/register", {"email": reg_email, "password": "secret12", "name": "New User", "userType": "STUDENT"})
call("POST", "/auth/login", {"email": reg_email, "password": "secret12"})
call("POST", "/auth/login", {"email": reg_email, "password": "wrongpass"}, expect=401)

print(f"\n{'=' * 40}\nEdge tests: {passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
