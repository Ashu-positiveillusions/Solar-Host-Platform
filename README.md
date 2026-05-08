# Solar Host Platform

Production-grade backend assignment for a solar consultation discovery platform with geospatial discovery, asynchronous processing, and operational observability.

## 1) Project Overview

Solar Host Platform enables consultants to discover rooftop hosts and schedule meetings safely across tenants.

- Consultants authenticate using JWT.
- Nearby search uses MongoDB geospatial query + Redis geohash/geo indexing + response caching.
- Consultant GPS updates stream via Socket.io and persist in Redis with TTL.
- Meeting notifications are queued asynchronously with retries and DLQ fallback.
- Observability includes metrics, dashboards, and structured logs.

## 2) Architecture Overview

```text
                      Consultant / Admin Clients
                                |
                       HTTP + WebSocket
                                |
                     +----------------------+
                     |  Express API Server  |
                     |  - Auth (JWT)        |
                     |  - Hosts geosearch   |
                     |  - Meeting schedule  |
                     +----------+-----------+
                                |
        +-----------------------+-------------------------+
        |                                                 |
+---------------------+                          +---------------------+
|      MongoDB        |                          |        Redis        |
|  Hosts + Meetings   |                          | geo index + cache + |
|  2dsphere indexing  |                          | gps + queue + rlimit|
+---------------------+                          +----------+----------+
                                                            |
                                                            v
                                                +----------------------+
                                                |  BullMQ Notification |
                                                |      Worker          |
                                                | retries + backoff    |
                                                | DLQ fallback         |
                                                +----------------------+

                      +-------------------+   scrape   +------------------+
                      |   Prometheus      +<-----------+ API/Worker metrics|
                      +---------+---------+            +------------------+
                                |
                                v
                      +-------------------+
                      |      Grafana      |
                      | dashboard + alerts|
                      +-------------------+
```

## 3) Tech Stack Decisions

- `Node.js + TypeScript + Express`: fast delivery with strict typing and simple deployment.
- `MongoDB`: authoritative host storage with `2dsphere` geospatial index.
- `Redis`: geo index, cache, rate-limit store, GPS state, and queue broker.
- `BullMQ`: resilient retries/backoff for notification workflows.
- `Socket.io`: realtime consultant location tracking.
- `Prometheus + Grafana`: measurable reliability and latency visibility.
- `Pino`: structured logs ready for Loki-style ingestion.

## 4) Geosearch Implementation

- Hosts store GeoJSON `Point` coordinates `[lng, lat]`.
- Mongo index: `hostSchema.index({ location: "2dsphere" })`.
- Endpoints:
  - `GET /api/hosts/nearby`
  - `GET /api/nearby-hosts` (assignment-compatible alias)
- Query algorithm:
  1. Check response cache `nearby:{tenantId}:{geohash}:{radius}` (TTL 300s).
  2. Run Redis geo query from tenant geo index `geo:hosts:{tenantId}`.
  3. Hydrate IDs from Mongo for correctness.
  4. Fallback to Mongo `$near` when Redis geo candidates are absent.

## 5) Multi-Tenancy Strategy

- Every `/api/*` request requires `x-tenant-id`.
- Tenant is injected into request context by middleware.
- Repository queries and queue payloads include tenant isolation.
- No DB-per-tenant complexity; logical isolation only.

## 6) Queue + Eventual Consistency

1. `POST /api/meetings/schedule` writes meeting immediately.
2. Notification job is queued to `meeting-notification-queue`.
3. Worker processes asynchronously with 20% simulated failures.
4. Retries use exponential backoff (5 attempts).
5. Exhausted jobs are copied to DLQ (`meeting-notification-dlq`).

Result: user-facing API remains fast; temporary failures recover; terminal failures are retained for replay.

BullMQ is intentionally chosen as an SQS-like local queue, with retries/backoff/DLQ semantics equivalent to production SQS consumer patterns.

## 7) Security and Quality

- JWT auth middleware on protected routes.
- Joi validation + input sanitization.
- Redis-backed distributed rate limiting on nearby-host endpoints.
- Structured request context logging (`requestId`, `tenantId`).
- Global error handling and graceful shutdown.

## 8) Observability

### API Metrics (`GET /metrics`, port 4000)

- `http_requests_total`
- `http_request_duration_ms`
- `http_errors_total`
- `cache_hits_total`, `cache_misses_total`
- `socket_active_connections`, `socket_connections_total`, `socket_disconnects_total`

### Worker Metrics (`GET /metrics`, port 4001)

- `queue_jobs_processed_total`
- `queue_jobs_failed_total`
- `queue_jobs_retried_total`

### Logging

- Pino JSON logs for API and worker.
- Includes method, endpoint, status, requestId, tenantId, and retry/failure events.

## 9) AWS Mapping

| Local Component       | AWS Equivalent                |
| --------------------- | ----------------------------- |
| Express API           | ECS / EC2                     |
| Redis                 | ElastiCache                   |
| MongoDB               | Atlas                         |
| BullMQ queue          | SQS                           |
| Worker                | ECS Service / Lambda consumer |
| Socket.io             | API Gateway WebSocket         |
| Notification fanout   | SNS                           |
| Screenshots/artifacts | S3                            |
| Prometheus            | AMP / CloudWatch              |
| Grafana               | Amazon Managed Grafana        |

### Exact AWS target architecture + failure paths

- **Ingress and API layer**
  - API Gateway + ALB routes to ECS API tasks across multi-AZ.
  - Failure path: if one API task fails, ALB health checks remove it and route to healthy tasks.
- **Storage and cache**
  - MongoDB Atlas as source of truth; ElastiCache Redis for geo/index/cache/realtime state.
  - Failure path: on Redis geo/cache miss, API falls back to Mongo geospatial query.
- **Async processing**
  - SQS standard queue for meeting notifications consumed by ECS workers or Lambda.
  - Failure path: transient failures retry with exponential backoff; exhausted messages are sent to DLQ; replay tool drains DLQ after downstream recovery.
- **Notification fanout**
  - SNS used to fanout to webhook, email, and WhatsApp channels.
  - Failure path: channel-level failures are isolated; failed channel deliveries emit events for retry workflows.
- **Observability**
  - CloudWatch/AMP collects metrics; Managed Grafana dashboards and alerting.
  - Failure path: alert policies trigger on latency, queue backlog, and DLQ growth.

## 10) CI/CD Pipeline Flow (Reference)

```text
Developer Push
    |
GitHub Actions CI
    |- npm ci + typecheck + tests
    |- docker build + image scan
    |- push image to registry
    |
Deploy
    |- API rollout
    |- Worker rollout
    |- config/secrets injection
    |
Runtime
    |- API Gateway -> API
    |- SQS -> Worker -> SNS/Webhook targets
    |- Metrics/logs to dashboards and alerts
```

## 11) Running Locally

### Setup

```bash
docker compose up --build -d
docker compose exec app node dist/seed.js
```

### Core environment variables

- `PORT`: API service port (default `4000`)
- `WORKER_METRICS_PORT`: worker metrics port (default `4001`)
- `MONGO_URI`: Mongo connection string
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_DB`: Redis connectivity
- `JWT_SECRET`, `JWT_EXPIRES_IN`: authentication configuration
- `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`: distributed rate limit policy

### High-volume seed for deep dashboard analysis

```bash
docker compose exec -e SEED_PER_TENANT=2000 app node dist/seed-large.js
```

### Service URLs

- API: [http://localhost:4000](http://localhost:4000)
- Swagger: [http://localhost:4000/docs](http://localhost:4000/docs)
- API Metrics: [http://localhost:4000/metrics](http://localhost:4000/metrics)
- Worker Metrics: [http://localhost:4001/metrics](http://localhost:4001/metrics)
- Prometheus: [http://localhost:9090](http://localhost:9090)
- Grafana: [http://localhost:3000](http://localhost:3000)
- Redis Exporter Metrics: [http://localhost:9121/metrics](http://localhost:9121/metrics)

## 12) Project Structure

```text
src/
 ├── config/              # environment validation and runtime config
 ├── modules/             # auth, hosts, meetings, gps, monitoring
 ├── middleware/          # auth, validation, tenant/request context, rate limit
 ├── db/                  # Mongo connection
 ├── redis/               # Redis client
 ├── queues/              # BullMQ queue definitions
 ├── workers/             # async notification worker
 ├── metrics/             # Prometheus metric registry
 ├── routes/              # API route mounting + alias endpoints
 ├── docs/                # Swagger/OpenAPI setup
 ├── sockets/             # Socket.io server bootstrap
 ├── logger/              # Pino logger
 ├── seed.ts              # base seed script
 └── seed-large.ts        # high-volume seed script
```

## 13) API Documentation

### Auth

- `POST /api/auth/login`

### Hosts

- `GET /api/hosts/nearby`
- `GET /api/nearby-hosts` (alias)

### Meetings

- `POST /api/meetings/schedule`

### Monitoring

- `GET /health`
- `GET /metrics` (API + Worker ports)

### Realtime GPS

- Socket event: `consultant:location:update`
- Redis key: `consultant:{consultantId}:location` TTL 300s

## 14) Load testing for Grafana insights

1. Seed at scale (`seed-large`).
2. Run smoke loop: `for i in {1..10}; do ./scripts/smoke.sh; done`
3. Run websocket client load for sustained socket traffic.
4. In Grafana: set range `Last 30m`, refresh `5s`.
5. Inspect latency, throughput, cache ratio, queue failures/retries, and socket trends.

### One-command full load test

```bash
./scripts/load-test.sh
```

or

```bash
npm run load:test
```

Tunable env vars:

- `RUN_SECONDS` (default `180`)
- `API_CONCURRENCY` (default `8`)
- `SOCKET_CLIENTS` (default `20`)

Example:

```bash
RUN_SECONDS=300 API_CONCURRENCY=12 SOCKET_CLIENTS=40 ./scripts/load-test.sh
```

### Redis dashboard

Grafana now includes a dedicated dashboard:

- `Solar Host Redis`

It visualizes:

- Redis availability (`redis_up`)
- DB0 key count
- memory usage
- commands/sec
- keyspace hits/misses
- evictions/expired keys
- network throughput

## Monitoring Screenshots

### Grafana Dashboard Screenshot

<img src="./docs/screenshots/1.png" alt="Grafana Overview" width="100%" />

### Redis Dashboard Screenshot

<img src="./docs/screenshots/2.png" alt="Grafana Redis" width="100%" />

### Prometheus Metrics Screenshot

<img src="./docs/screenshots/3.png" alt="Prometheus Targets" width="100%" />

## 15) Security and observability enhancements roadmap

- **OWASP hardening (next step)**
  - strict CSP tuning per deployment origin/domain policy
  - audit logging for security-sensitive actions (login attempts, auth failures, admin operations)
  - secret rotation policy using cloud secret managers and short-lived credentials
- **Tracing (future enhancement)**
  - add OpenTelemetry tracing across API and worker flows for end-to-end request/job correlation
  - propagate requestId/traceId from API to queue job payload and worker logs
