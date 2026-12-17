#!/bin/bash
set -x
sudo bash <<'ROOT'
set -x
cat > /etc/campusfix-aws.env <<ENVEOF
AWS_ACCESS_KEY_ID=__AWS_ACCESS_KEY_ID__
AWS_SECRET_ACCESS_KEY=__AWS_SECRET_ACCESS_KEY__
AWS_SESSION_TOKEN=__AWS_SESSION_TOKEN__
AWS_DEFAULT_REGION=us-east-1
ENVEOF
chmod 600 /etc/campusfix-aws.env
mkdir -p /etc/systemd/system/docker.service.d
cat > /etc/systemd/system/docker.service.d/aws.conf <<EOFD
[Service]
Environment=AWS_ACCESS_KEY_ID=__AWS_ACCESS_KEY_ID__
Environment=AWS_SECRET_ACCESS_KEY=__AWS_SECRET_ACCESS_KEY__
Environment=AWS_SESSION_TOKEN=__AWS_SESSION_TOKEN__
Environment=AWS_DEFAULT_REGION=us-east-1
EOFD
systemctl daemon-reload
systemctl restart docker
sleep 5
cd /opt/campusfix
set -a; . /etc/campusfix-aws.env; set +a
export DATABASE_URL='postgresql+psycopg://campusfix:Campusfix123!@campusfix-db.cuseqlzae8mj.us-east-1.rds.amazonaws.com:5432/campusfix'
export JWT_SECRET=cf-cloud-jwt-9f2e4b7a1c8d0e6f4a2b8c1d5e7f3a9b
export S3_BUCKET=campusfix-assets-452430923430
export AWS_REGION=us-east-1
export SEED_ON_STARTUP=true
export ENVIRONMENT=production
export CORS_ORIGINS='*'
docker compose -f docker-compose.cloud.yml up -d --no-build
sleep 10
docker ps -a
curl -s http://localhost:8000/api/health
echo
echo REFRESH_DONE
ROOT
