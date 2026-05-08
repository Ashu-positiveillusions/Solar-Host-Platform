#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:4000}"
WORKER_METRICS_URL="${WORKER_METRICS_URL:-http://localhost:4001/metrics}"
TENANT_ID="${TENANT_ID:-SQ_KA_BANGALORE}"
EMAIL="${EMAIL:-consultant@solar.com}"
PASSWORD="${PASSWORD:-Password@123}"
LAT="${LAT:-12.9716}"
LNG="${LNG:-77.5946}"
RADIUS="${RADIUS:-10000}"

echo "==> Smoke test starting"
echo "BASE_URL=${BASE_URL}"
echo "WORKER_METRICS_URL=${WORKER_METRICS_URL}"
echo "TENANT_ID=${TENANT_ID}"

echo
echo "1) Login"
LOGIN_RESPONSE="$(curl -sS -X POST "${BASE_URL}/api/auth/login" \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: ${TENANT_ID}" \
  -d "{\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}")"

TOKEN="$(echo "${LOGIN_RESPONSE}" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"
if [[ -z "${TOKEN}" ]]; then
  echo "Login failed. Response:"
  echo "${LOGIN_RESPONSE}"
  exit 1
fi
echo "Login successful"

echo
echo "2) Nearby hosts query"
NEARBY_RESPONSE="$(curl -sS -X GET "${BASE_URL}/api/hosts/nearby?lat=${LAT}&lng=${LNG}&radius=${RADIUS}" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "x-tenant-id: ${TENANT_ID}")"

HOST_ID="$(echo "${NEARBY_RESPONSE}" | sed -n 's/.*"_id":"\([^"]*\)".*/\1/p' | head -n 1)"
if [[ -z "${HOST_ID}" ]]; then
  echo "Nearby hosts returned no host IDs. Response:"
  echo "${NEARBY_RESPONSE}"
  echo
  echo "Tip: run seed if not done yet:"
  echo "docker compose exec app node dist/seed.js"
  exit 1
fi
echo "Nearby hosts successful, hostId=${HOST_ID}"

echo
echo "3) Schedule meeting (async queue)"
SCHEDULED_AT="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
MEETING_RESPONSE="$(curl -sS -X POST "${BASE_URL}/api/meetings/schedule" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "x-tenant-id: ${TENANT_ID}" \
  -d "{\"consultantId\":\"consultant-1\",\"hostId\":\"${HOST_ID}\",\"scheduledAt\":\"${SCHEDULED_AT}\"}")"

if [[ "${MEETING_RESPONSE}" != *"\"meetingId\""* ]]; then
  echo "Meeting schedule failed. Response:"
  echo "${MEETING_RESPONSE}"
  exit 1
fi
echo "Meeting scheduling accepted"

echo
echo "4) API metrics checks"
METRICS="$(curl -sS -X GET "${BASE_URL}/metrics")"

for metric in \
  "http_requests_total" \
  "http_request_duration_ms" \
  "cache_hits_total" \
  "cache_misses_total" \
  "socket_active_connections"
do
  METRIC_LINE="$(echo "${METRICS}" | sed -n "/^${metric}/p" | sed -n "1p")"
  if [[ -z "${METRIC_LINE}" ]]; then
    echo "Missing metric: ${metric}"
    exit 1
  fi
done
echo "API metrics endpoint contains required metrics"

echo
echo "5) Worker queue metrics checks"
WORKER_METRICS=""
for _ in $(seq 1 20); do
  WORKER_METRICS="$(curl -sS -X GET "${WORKER_METRICS_URL}" || true)"
  if [[ "${WORKER_METRICS}" == *"queue_jobs_processed_total"* ]] || [[ "${WORKER_METRICS}" == *"queue_jobs_failed_total"* ]]; then
    break
  fi
  sleep 1
done

for metric in \
  "queue_jobs_processed_total" \
  "queue_jobs_failed_total" \
  "queue_jobs_retried_total"
do
  METRIC_LINE="$(echo "${WORKER_METRICS}" | sed -n "/^${metric}/p" | sed -n "1p")"
  if [[ -z "${METRIC_LINE}" ]]; then
    echo "Missing worker metric: ${metric}"
    echo "Ensure worker is running and exposed on ${WORKER_METRICS_URL}"
    exit 1
  fi
done
echo "Worker metrics endpoint contains required queue metrics"

echo
echo "==> Smoke test passed"
