# CampusFix

A full-stack university complaint & maintenance management system. Students report
facility problems (with QR-code asset tags), managers triage and assign technicians,
technicians update repair status, and admins manage the whole directory — with live
dashboards for every role.

## Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 19 + Vite 6, Tailwind CSS v4, react-router-dom 7, Recharts, lucide-react, qrcode.react, Axios |
| Backend  | FastAPI, SQLAlchemy, Pydantic Settings, PyJWT + bcrypt, SQLite (dev) / PostgreSQL (prod) |
| Tests    | pytest + FastAPI TestClient (28 API tests), Playwright E2E (43 checks) |
| Deploy   | Docker + docker-compose (nginx SPA + `/api` proxy), cloud-ready env config |

## Features

- **Auth & roles**: JWT login, roles `ADMIN / MANAGER / TECHNICIAN / USER`, route- and API-level RBAC.
- **Complaint lifecycle**: submit → assign → in progress → resolved → user confirmation → closed, with comments, history, priorities, and photo/repair notes.
- **QR flow**: printable per-asset QR codes; scanning deep-links to `/complaints/new?asset=CODE` and pre-fills building/room/department.
- **Directory**: departments, buildings, rooms, assets, users — full admin CRUD.
- **Dashboards**: per-role stats, status/priority series, monthly trends (shapes verified by E2E).
- **Notifications**: per-role feed with read/read-all.

## Quick start (Windows, local dev)

```powershell
# 1) Start backend (http://localhost:8000) + frontend (http://localhost:5173)
.\start.ps1

# 2) Stop everything
.\stop.ps1
```

`start.ps1` creates `.venv` and installs dependencies on first run, seeds the demo
database automatically on backend startup, and prints the demo logins below.

Manual alternative:

```powershell
# Backend
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Frontend (new terminal, project root)
npm install
npm run dev
```

### Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@campusfix.local | `admin123` |
| Manager | manager@campusfix.local | `manager123` |
| Technician | technician@campusfix.local | `tech123` |
| Student | student@campusfix.local | `student123` |

(Other seeded users use `campus123`.)

## Configuration

- Frontend: `.env` (see `.env.example`) — `VITE_API_BASE_URL`, `VITE_APP_NAME`, `VITE_APP_URL`.
- Backend: `backend/.env` (see `backend/.env.example`) — `DATABASE_URL`, `JWT_SECRET`,
  `CORS_ORIGINS`, `SEED_ON_STARTUP`, `ENVIRONMENT`.
- Default DB is SQLite (`backend/campusfix.db`); set `DATABASE_URL` to a PostgreSQL
  URL to switch — no code changes required.

## Reset / seed data

```powershell
cd backend
..\.venv\Scripts\python.exe -m app.seed --reset   # drop + reseed demo data
..\.venv\Scripts\python.exe -m app.seed           # seed only if empty
```

## Tests

```powershell
# Backend API tests (28)
cd backend
..\.venv\Scripts\python.exe -m pytest -q

# Frontend lint + build
npm run lint
npm run build

# E2E (starts from a fresh seeded DB; requires backend + frontend running)
cd e2e
npm install
node verify.mjs
```

## Docker (mirrors the cloud deployment)

```bash
docker compose up --build
# App:  http://localhost:8080  (nginx serves the SPA and proxies /api)
# API:  http://localhost:8000
```

Compose runs PostgreSQL 16 + the FastAPI backend (auto-seeds) + an nginx frontend.

## Project structure

```
campusfix/
├── src/                    # React app (pages per role, components, services, data)
├── backend/
│   ├── app/
│   │   ├── main.py         # FastAPI app, CORS, auto-seed
│   │   ├── models.py       # SQLAlchemy models
│   │   ├── routers/        # auth, complaints, dashboard, directory, notifications
│   │   ├── security.py     # bcrypt + JWT
│   │   └── seed.py         # idempotent demo seeding (--reset)
│   ├── tests/              # pytest API suite
│   └── Dockerfile
├── docker/                 # frontend.Dockerfile + nginx.conf
├── e2e/                    # Playwright E2E suite
├── tools/                  # seed exporter + codemods
├── docker-compose.yml
└── start.ps1 / stop.ps1    # local dev scripts
```

## Deploy to AWS Learner Lab — LIVE

| Piece | AWS service | Details |
|---|---|---|
| App + API | **EC2** `t3.small` (Amazon Linux 2023) | `http://34.227.57.190:8080` (nginx SPA + `/api` proxy), API on `:8000` |
| Data | **RDS PostgreSQL** `db.t3.micro` | `campusfix-db.cuseqlzae8mj.us-east-1.rds.amazonaws.com`, auto-seeded (19 users, 9 classrooms, 54 assets, 28 complaints) |
| Images | **S3** | bucket `campusfix-assets-452430923430` — repair photos via presigned URLs (7 days), falls back to local disk if creds expire |
| Logs | **CloudWatch Logs** | log group `/campusfix/stack`, streams `backend` + `frontend` (docker awslogs driver) |
| IAM | instance profile not available in Learner Lab | session credentials embedded via user-data (`deploy/userdata-cloud.sh`); in a normal account use role `campusfix-ec2-role` with S3 write + CloudWatch agent policies |
| Network | VPC default + 2 security groups | `campusfix-web` (22/8000/8080), `campusfix-db` (5432 only from web SG) |

Deployment flow used: zip → S3 → EC2 user-data (`deploy/userdata-cloud.sh`) pulls the
zip, installs Docker + compose + buildx, and runs
`docker compose -f docker-compose.cloud.yml up -d --build` (RDS URL + S3 bucket +
awslogs injected via env). Demo logins work on the live URL with the accounts below.
Email: complaints auto-resolve the floor in-charge (`CC-1NN` → floor 1-3) and open a
pre-filled mail composer; set `EMAIL_PROVIDER=ses` + verified identities to send via SES.

### After deployment

```bash
ssh -i campusfix-key2.pem ec2-user@34.227.57.190
cd /opt/campusfix
docker compose -f docker-compose.cloud.yml logs -f backend
docker compose -f docker-compose.cloud.yml up -d --build   # redeploy after code changes
```

Set a real secret in production: edit `docker-compose.cloud.yml` (`JWT_SECRET`) or
export it before `docker compose up`.

### Redeploying from scratch (same account)

```powershell
# 1) Refresh the artifact (exclude node_modules/.venv/dist/*.db/e2e)
#    campusfix.zip -> s3://campusfix-assets-452430923430/campusfix.zip
# 2) Substitute __AWS_ACCESS_KEY_ID__/__AWS_SECRET_ACCESS_KEY__/__AWS_SESSION_TOKEN__/
#    __S3_BUCKET__/__RDS_HOST__ in deploy/userdata-cloud.sh, then:
aws ec2 run-instances --image-id ami-0ed59cbb87dfa8dba --instance-type t3.small `
  --key-name campusfix-key2 --security-group-ids sg-03db84b5c1f8fc6c2 `
  --metadata-options HttpTokens=required,HttpPutResponseHopLimit=2 `
  --user-data fileb://deploy/userdata-cloud.sh
```

## Notes for cloud conversion

- **Database**: swap `DATABASE_URL` to Amazon RDS (PostgreSQL) — SQLAlchemy handles the rest.
- **Backend**: `backend/Dockerfile` runs on any container platform (ECS/Fargate, App Runner,
  Kubernetes); health check exposed at `/api/health`.
- **Frontend**: static build behind nginx (or S3 + CloudFront); `/api` proxy in
  `docker/nginx.conf` shows the origin-relative API pattern (`VITE_API_BASE_URL=/api`).
- **Secrets**: all secrets come from environment variables (`JWT_SECRET`, `CORS_ORIGINS`, …) —
  inject via your orchestrator's secret store.
- **Local → cloud**: the same `docker compose` images deploy unchanged; only the env vars
  and a managed Postgres URL differ.
