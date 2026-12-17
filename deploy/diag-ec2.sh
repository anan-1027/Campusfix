#!/bin/bash
set -x
aws logs get-log-events --log-group-name /campusfix/stack --log-stream-name backend --start-from-head --max-items 5 --query "events[].message" --output text 2>&1 | head -8
echo ====
aws logs get-log-events --log-group-name /campusfix/stack --log-stream-name probe --start-from-head --max-items 3 --query "events[].message" --output text 2>&1 | head -4
echo ====
aws logs describe-log-streams --log-group-name /campusfix/stack --order-by LastEventTime --descending --max-items 6 --query "logStreams[].[logStreamName,lastEventTime]" --output text 2>&1
echo ====BOTO3====
sudo docker exec -i campusfix-backend-1 python - <<'PY'
import boto3, traceback
try:
    s3 = boto3.client("s3", region_name="us-east-1")
    print("buckets:", [b["Name"] for b in s3.list_buckets()["Buckets"]])
    r = s3.put_object(Bucket="campusfix-assets-452430923430", Key="probe.txt", Body=b"probe")
    print("put ok:", r["ETag"])
except Exception:
    traceback.print_exc()
PY
echo ====UPLOADLOG====
sudo docker logs campusfix-backend-1 2>&1 | tail -15
