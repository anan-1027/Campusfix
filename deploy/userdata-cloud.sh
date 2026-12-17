#!/bin/bash
# User-data for the CampusFix EC2 instance (Amazon Linux 2023).
# Launch with: aws ec2 run-instances ... --user-data fileb://deploy/userdata-cloud.sh
# Requires: S3 bucket with campusfix.zip, RDS postgres, security groups campusfix-web/db,
#           key pair, CloudWatch log group /campusfix/stack.
# NOTE (Learner Lab): IAM instance profiles are unavailable, so session credentials are
# embedded below at launch time. They expire with the lab session; the app keeps serving
# and image uploads fall back to local disk. Replace the AWS_* lines with an instance
# profile in a normal AWS account.
exec > /var/log/campusfix-userdata.log 2>&1
set -x

cat > /etc/campusfix-aws.env <<ENVEOF
AWS_ACCESS_KEY_ID=__AWS_ACCESS_KEY_ID__
AWS_SECRET_ACCESS_KEY=__AWS_SECRET_ACCESS_KEY__
AWS_SESSION_TOKEN=__AWS_SESSION_TOKEN__
AWS_DEFAULT_REGION=us-east-1
ENVEOF
chmod 600 /etc/campusfix-aws.env
set -a; . /etc/campusfix-aws.env; set +a

# Heartbeat: stream the user-data log to S3 so progress is visible without SSH.
( while true; do aws s3 cp /var/log/campusfix-userdata.log s3://__S3_BUCKET__/userdata.log --only-show-errors; sleep 20; done ) &

dnf install -y docker unzip || true
systemctl enable --now docker

# Compose v2 plugin + buildx (compose build requires buildx >= 0.17).
if ! docker compose version >/dev/null 2>&1; then
  mkdir -p /usr/local/lib/docker/cli-plugins
  curl -fsSL https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64 -o /usr/local/lib/docker/cli-plugins/docker-compose
  chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
fi
if ! docker buildx version >/dev/null 2>&1 || docker buildx version | grep -qE 'v0\.([0-9]|1[0-6])\.'; then
  mkdir -p /usr/local/lib/docker/cli-plugins
  curl -fsSL https://github.com/docker/buildx/releases/download/v0.38.0/buildx-v0.38.0.linux-amd64 -o /usr/local/lib/docker/cli-plugins/docker-buildx
  chmod +x /usr/local/lib/docker/cli-plugins/docker-buildx
fi

# Give the docker daemon the same creds so the awslogs driver works.
mkdir -p /etc/systemd/system/docker.service.d
cat > /etc/systemd/system/docker.service.d/aws.conf <<EOF
[Service]
Environment=AWS_ACCESS_KEY_ID=$AWS_ACCESS_KEY_ID
Environment=AWS_SECRET_ACCESS_KEY=$AWS_SECRET_ACCESS_KEY
Environment=AWS_SESSION_TOKEN=$AWS_SESSION_TOKEN
Environment=AWS_DEFAULT_REGION=us-east-1
EOF
systemctl daemon-reload
systemctl restart docker

for i in $(seq 1 30); do aws s3 cp s3://__S3_BUCKET__/campusfix.zip /tmp/campusfix.zip && break; sleep 10; done
rm -rf /opt/campusfix
mkdir -p /opt/campusfix
if command -v unzip >/dev/null 2>&1; then unzip -q /tmp/campusfix.zip -d /opt/campusfix; else python3 -c "import zipfile; zipfile.ZipFile('/tmp/campusfix.zip').extractall('/opt/campusfix')"; fi

cd /opt/campusfix
export DATABASE_URL="postgresql+psycopg://campusfix:Campusfix123!@__RDS_HOST__:5432/campusfix"
export JWT_SECRET=cf-cloud-jwt-9f2e4b7a1c8d0e6f4a2b8c1d5e7f3a9b
export S3_BUCKET=__S3_BUCKET__
export AWS_REGION=us-east-1
export SEED_ON_STARTUP=true
export ENVIRONMENT=production
export CORS_ORIGINS=*

# Fallback logging if awslogs cannot start (keeps containers up with local json logs).
cat > /opt/campusfix/docker-compose.locallog.yml <<LOGEOF
services:
  backend:
    logging:
      driver: local
  frontend:
    logging:
      driver: local
LOGEOF

docker compose -f docker-compose.cloud.yml up -d --build || {
  echo "awslogs attempt failed, retrying with local logging"
  docker compose -f docker-compose.cloud.yml -f docker-compose.locallog.yml up -d --build
}
docker ps -a
echo USERDATA_DONE
