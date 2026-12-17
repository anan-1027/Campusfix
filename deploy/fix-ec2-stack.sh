#!/bin/bash
set -x
sudo bash <<'ROOT'
set -x
cd /opt/campusfix
grep -q boto3 backend/requirements.txt || echo 'boto3>=1.34' >> backend/requirements.txt
cat backend/requirements.txt
set -a; . /etc/campusfix-aws.env; set +a
export DATABASE_URL='postgresql+psycopg://campusfix:__RDS_PASSWORD__@campusfix-db.cuseqlzae8mj.us-east-1.rds.amazonaws.com:5432/campusfix'
export JWT_SECRET=__JWT_SECRET__
export S3_BUCKET=campusfix-assets-452430923430
export AWS_REGION=us-east-1
export SEED_ON_STARTUP=true
export ENVIRONMENT=production
export CORS_ORIGINS='*'
docker compose -f docker-compose.cloud.yml up -d --build backend
sleep 5
docker ps -a
echo BACKEND_REBUILT
ROOT
