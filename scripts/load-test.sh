#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:4000}"
TENANT_ID="${TENANT_ID:-SQ_KA_BANGALORE}"
EMAIL="${EMAIL:-consultant@solar.com}"
PASSWORD="${PASSWORD:-Password@123}"
LAT="${LAT:-12.9716}"
LNG="${LNG:-77.5946}"
RADIUS="${RADIUS:-5000}"
RUN_SECONDS="${RUN_SECONDS:-180}"
API_CONCURRENCY="${API_CONCURRENCY:-8}"
SOCKET_CLIENTS="${SOCKET_CLIENTS:-20}"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required to run socket load generation."
  exit 1
fi

if [[ ! -f "./scripts/smoke.sh" ]]; then
  echo "Run this script from repository root (scripts/smoke.sh not found)."
  exit 1
fi

if [[ ! -d "./node_modules/socket.io-client" ]]; then
  echo "socket.io-client not installed. Run: npm install"
  exit 1
fi

echo "==> Starting full load test"
echo "BASE_URL=${BASE_URL}"
echo "TENANT_ID=${TENANT_ID}"
echo "RUN_SECONDS=${RUN_SECONDS}"
echo "API_CONCURRENCY=${API_CONCURRENCY}"
echo "SOCKET_CLIENTS=${SOCKET_CLIENTS}"

TOKEN="$(curl -sS -X POST "${BASE_URL}/api/auth/login" \
  -H "Content-Type: application/json" \
  -H "x-tenant-id: ${TENANT_ID}" \
  -d "{\"email\":\"${EMAIL}\",\"password\":\"${PASSWORD}\"}" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"

if [[ -z "${TOKEN}" ]]; then
  echo "Failed to obtain token. Check API availability and credentials."
  exit 1
fi

END_TS=$((SECONDS + RUN_SECONDS))

api_worker() {
  local id="$1"
  while [[ $SECONDS -lt $END_TS ]]; do
    curl -sS "${BASE_URL}/api/hosts/nearby?lat=${LAT}&lng=${LNG}&radius=${RADIUS}" \
      -H "Authorization: Bearer ${TOKEN}" \
      -H "x-tenant-id: ${TENANT_ID}" > /dev/null || true

    local now
    now="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
    curl -sS -X POST "${BASE_URL}/api/meetings/schedule" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer ${TOKEN}" \
      -H "x-tenant-id: ${TENANT_ID}" \
      -d "{\"consultantId\":\"consultant-${id}\",\"hostId\":\"load-host-${id}\",\"scheduledAt\":\"${now}\"}" > /dev/null || true

    curl -sS "${BASE_URL}/metrics" > /dev/null || true
    sleep 0.2
  done
}

for i in $(seq 1 "${API_CONCURRENCY}"); do
  api_worker "${i}" &
done

node -e "
const { io } = require('socket.io-client');
const baseUrl = process.env.BASE_URL || 'http://localhost:4000';
const clients = Number(process.env.SOCKET_CLIENTS || 20);
const runSeconds = Number(process.env.RUN_SECONDS || 180);
const all = [];
for (let i = 0; i < clients; i++) {
  const s = io(baseUrl, { transports: ['websocket'] });
  s.on('connect', () => {
    const timer = setInterval(() => {
      s.emit('consultant:location:update', {
        consultantId: 'consultant-' + i,
        lat: 12.9 + Math.random() * 0.2,
        lng: 77.5 + Math.random() * 0.2,
        timestamp: new Date().toISOString()
      });
    }, 1000);
    s.on('disconnect', () => clearInterval(timer));
  });
  all.push(s);
}
setTimeout(() => {
  all.forEach((s) => s.disconnect());
  process.exit(0);
}, runSeconds * 1000);
" &

wait
echo "==> Load test complete"
echo "Check Grafana dashboards: Solar Host Platform + Solar Host Redis"
