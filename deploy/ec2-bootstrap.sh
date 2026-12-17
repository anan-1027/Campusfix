#!/bin/bash
# CampusFix - AWS EC2 bootstrap (Amazon Linux 2023 or Ubuntu).
# Paste as EC2 "User data" when launching the instance, or run as root:
#   curl -fsSL http://YOUR_SERVER/deploy-ec2.sh | bash
# After it finishes: App on http://<public-ip>:8080, API on :8000.
set -euo pipefail

echo "[1/5] Installing Docker..."
if command -v dnf >/dev/null 2>&1; then
  # Amazon Linux 2023
  dnf install -y docker git || true
  systemctl enable --now docker
  # docker compose plugin
  if ! docker compose version >/dev/null 2>&1; then
    mkdir -p /usr/local/lib/docker/cli-plugins
    curl -fsSL https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64 \
      -o /usr/local/lib/docker/cli-plugins/docker-compose
    chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
  fi
else
  # Ubuntu / Debian
  apt-get update -y
  apt-get install -y docker.io docker-compose-v2 git curl
  systemctl enable --now docker
fi

echo "[2/5] Fetching CampusFix..."
APP_DIR=/opt/campusfix
if [ -d "$APP_DIR" ]; then
  echo "Existing install found at $APP_DIR - leaving it in place (update via git/docker compose)."
else
  # If a tarball was uploaded next to this script, use it; otherwise clone a repo if provided.
  if [ -f /opt/campusfix.tar.gz ]; then
    mkdir -p "$APP_DIR"
    tar -xzf /opt/campusfix.tar.gz -C "$APP_DIR" --strip-components=1
  elif [ -n "${CAMPUSFIX_REPO:-}" ]; then
    git clone "$CAMPUSFIX_REPO" "$APP_DIR"
  else
    echo "WARNING: no /opt/campusfix.tar.gz and no CAMPUSFIX_REPO set."
    echo "Upload the project (scp -r ./campusfix ec2-user@<ip>:/opt/) and re-run, or set CAMPUSFIX_REPO."
    exit 1
  fi
fi

cd "$APP_DIR"

echo "[3/5] Building and starting containers (Postgres + API + nginx)..."
export JWT_SECRET="${JWT_SECRET:-change-me-$(head -c 16 /dev/urandom | md5sum | cut -c1-16)}"
docker compose down 2>/dev/null || true
docker compose up -d --build

echo "[4/5] Waiting for API health..."
for i in $(seq 1 40); do
  sleep 2
  if curl -fsS http://localhost:8000/api/health >/dev/null 2>&1; then
    echo "API healthy."
    break
  fi
done

echo "[5/5] Done."
echo "  App:  http://$(curl -fsS http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo '<public-ip>'):8080"
echo "  API:  http://<public-ip>:8000/api/health"
echo "  Logs: docker compose logs -f"
