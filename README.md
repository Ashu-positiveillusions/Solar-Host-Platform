# Solar Host Platform

Production-grade backend assignment for a solar consultation discovery platform. This implementation focuses on resilient architecture, geospatial discovery, realtime location streaming, async workflows, and production observability while staying realistic for a 2-3 day delivery scope.

## 1) Project Overview

Solar Host Platform enables consultants to discover and engage rooftop solar hosts at scale.

- Consultants authenticate and receive JWT access tokens.
- Consultant devices stream live GPS updates via Socket.io.
- Nearby hosts are queried via MongoDB geospatial search and cached in Redis.
- Meeting scheduling is accepted synchronously but notification delivery is handled asynchronously via BullMQ workers.
- Platform behavior is observable through Prometheus metrics and Grafana dashboards.

Architecture goals:
- clear modular boundaries
- tenant-safe data access
- predictable request handling and validation
- operational visibility (metrics/logs/health)
- deployable local infra with Docker Compose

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
|  Hosts + Meetings   |                          | cache + gps + queue |
|  2dsphere indexing  |                          +----------+----------+
+---------------------+                                     |
                                                            v
                                                +----------------------+
                                                |  BullMQ Notification |
                                                |      Worker          |
                                                | retries + backoff    |
                                                | DLQ fallback         |
                                                +----------------------+

                      +-------------------+   scrape   +------------------+
                      |   Prometheus      +<-----------+ /metrics endpoint |
                      +---------+---------+            +------------------+
                                |
                                v
                      +-------------------+
                      |      Grafana      |
                      | dashboard + alerts|
                      +-------------------+
```

## 3) Tech Stack Decisions

- `Node.js + TypeScript + Express`: fast backend iteration with strict typing and minimal framework overhead.
- `MongoDB`: natural fit for GeoJSON documents and `$near` geospatial querying with `2dsphere`.
- `Redis`: low-latency cache + location state store + BullMQ backend.
- `BullMQ`: robust retry/backoff semantics and worker model for resilient async processing.
- `Socket.io`: reliable bi-directional realtime channel for frequent GPS updates.
- `Prometheus + prom-client`: direct instrumentation for latency/error/cache/queue/socket metrics.
- `Grafana`: practical operational dashboard layer over Prometheus time-series.
- `Pino`: structured JSON logging suitable for production ingestion pipelines.

## 4) Geosearch Implementation

- Hosts are stored with GeoJSON `Point` location:
  - `location.type = "Point"`
  - `location.coordinates = [lng, lat]`
- Mongo index: `hostSchema.index({ location: "2dsphere" })`.
- Nearby endpoint:
  - `GET /api/hosts/nearby?lat=..&lng=..&radius=..`
  - query uses `$near` + `$maxDistance`.
- Redis caching strategy:
  - key: `nearby:{tenantId}:{lat}:{lng}:{radius}`
  - TTL: `300s`
  - metrics: `cache_hits_total`, `cache_misses_total`

## 5) Multi-Tenancy Strategy

Logical isolation is enforced via `tenantId`:

- All `/api/*` routes require `x-tenant-id` header.
- Tenant ID is attached to request context in middleware.
- Write/read paths include tenant scoping (for example host and meeting queries include `tenantId`).
- Strategy avoids DB-per-tenant complexity and remains scalable for this assignment scope.

## 6) Queue + Eventual Consistency

Meeting notification flow is asynchronous:

1. `POST /api/meetings/schedule` persists meeting record immediately.
2. API enqueues a BullMQ job and returns `202 Accepted`.
3. Worker simulates notification + webhook delivery.
4. Worker intentionally fails 20% of jobs to simulate external instability.
5. Retries are automatic (`attempts=5`, `exponential` backoff).
6. Jobs that exhaust retries are copied to DLQ (`meeting-notification-dlq`).

Why this ensures eventual consistency:
- temporary failures are retried automatically with increasing delay, reducing pressure on unstable dependencies
- processing is decoupled from user-facing API latency
- terminal failures are preserved in DLQ for replay/manual intervention rather than silent data loss

## 7) Observability

### Metrics (`GET /metrics`)

- request throughput: `http_requests_total`
- request latency: `http_request_duration_ms`
- error volume: `http_errors_total`
- cache effectiveness: `cache_hits_total`, `cache_misses_total`
- queue reliability: `queue_jobs_processed_total`, `queue_jobs_failed_total`, `queue_jobs_retried_total`
- realtime load: `socket_active_connections`

### Logging

Pino structured logs include:
- `requestId`
- `tenantId`
- method/endpoint
- status and latency context
- worker failure/retry events

### Health

- `GET /health` checks Mongo state and Redis ping.

## 8) AWS Mapping

| Local Component | AWS Equivalent |
|-----------------|----------------|
| Express API | ECS / EC2 |
| Redis | ElastiCache |
| MongoDB | Atlas |
| BullMQ | SQS (with worker consumers on ECS/Lambda) |
| Socket.io | API Gateway WebSocket + state service |
| Prometheus | CloudWatch + AMP (Managed Prometheus) |
| Grafana | Amazon Managed Grafana |

## 9) Scaling Strategy

- API horizontal scaling behind load balancer.
- Redis centralization allows shared cache + queue + transient GPS state across API replicas.
- Worker horizontal scaling is independent from API scaling.
- Queue naturally buffers spikes and smooths downstream notification load.
- Geosearch cache keying by tenant and coordinates avoids cross-tenant leakage and minimizes repeated DB load.

## 10) Future Improvements

- Kafka for richer event-driven integration patterns.
- Kubernetes for autoscaling and richer deployment controls.
- distributed tracing (OpenTelemetry) across API + worker.
- sagas/distributed transaction orchestration for external dependencies.
- CQRS for read/write optimization at higher scale.
- event sourcing for audit-heavy domain requirements.

## 11) Running Locally

### Prerequisites

- Docker + Docker Compose

### Setup

1. Ensure env exists:
   - `.env` is already included for local run defaults.
   - optionally copy `.env.example` and customize.

2. Start stack:

```bash
docker compose up --build
```

3. Seed sample host data:

```bash
docker compose exec app node dist/seed.js
```

### Service URLs

- API: [http://localhost:4000](http://localhost:4000)
- Swagger: [http://localhost:4000/docs](http://localhost:4000/docs)
- Health: [http://localhost:4000/health](http://localhost:4000/health)
- Metrics: [http://localhost:4000/metrics](http://localhost:4000/metrics)
- Prometheus: [http://localhost:9090](http://localhost:9090)
- Grafana: [http://localhost:3000](http://localhost:3000) (default `admin/admin`)

## 12) API Documentation

### Auth

- `POST /api/auth/login`
  - auth: not required
  - required header: `x-tenant-id`
  - body:
    ```json
    {
      "email": "consultant@solar.com",
      "password": "Password@123"
    }
    ```
  - response: JWT token

### Hosts

- `GET /api/hosts/nearby`
  - auth: Bearer token required
  - required header: `x-tenant-id`
  - query params: `lat`, `lng`, `radius`
  - sample:
    ```bash
    curl -H "Authorization: Bearer <token>" \
         -H "x-tenant-id: SQ_KA_BANGALORE" \
         "http://localhost:4000/api/hosts/nearby?lat=12.9716&lng=77.5946&radius=5000"
    ```

### Meetings

- `POST /api/meetings/schedule`
  - auth: Bearer token required
  - required header: `x-tenant-id`
  - body:
    ```json
    {
      "consultantId": "consultant-1",
      "hostId": "HOST_ID_FROM_NEARBY",
      "scheduledAt": "2026-12-31T10:00:00.000Z"
    }
    ```
  - behavior: returns immediately after queueing async notification

### Monitoring

- `GET /health` (public)
- `GET /metrics` (public, Prometheus scrape target)

### Realtime GPS

- Socket.io event: `consultant:location:update`
- payload:
  ```json
  {
    "consultantId": "consultant-1",
    "lat": 12.9716,
    "lng": 77.5946,
    "timestamp": "2026-05-07T17:00:00.000Z"
  }
  ```
- Redis storage key: `consultant:{consultantId}:location` with 300s TTL

## 13) Monitoring Screenshots Placeholders

### Grafana Dashboard Screenshot

_Add screenshot here after running load tests._

### Prometheus Metrics Screenshot

_Add screenshot here after scraping live API traffic._

---

## Security/Production Notes

- Helmet, CORS, input sanitization enabled.
- Joi validation added to all public API payloads/queries.
- JWT auth middleware on protected endpoints.
- Request IDs and tenant IDs captured in logs and error responses.
- Graceful shutdown implemented for API and worker.
 y