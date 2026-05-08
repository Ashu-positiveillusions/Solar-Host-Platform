import client from "prom-client";

client.collectDefaultMetrics();

export const requestCounter = new client.Counter({
  name: "http_requests_total",
  help: "Total HTTP requests",
  labelNames: ["method", "route", "status_code"]
});

export const requestLatency = new client.Histogram({
  name: "http_request_duration_ms",
  help: "HTTP latency in milliseconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [25, 50, 100, 200, 400, 800, 1500, 3000]
});

export const errorCounter = new client.Counter({
  name: "http_errors_total",
  help: "Total HTTP errors",
  labelNames: ["route", "status_code"]
});

export const cacheHitsCounter = new client.Counter({
  name: "cache_hits_total",
  help: "Total cache hits",
  labelNames: ["feature"]
});

export const cacheMissesCounter = new client.Counter({
  name: "cache_misses_total",
  help: "Total cache misses",
  labelNames: ["feature"]
});

export const queueProcessedCounter = new client.Counter({
  name: "queue_jobs_processed_total",
  help: "Total queue jobs processed",
  labelNames: ["queue"]
});

export const queueFailedCounter = new client.Counter({
  name: "queue_jobs_failed_total",
  help: "Total queue jobs failed",
  labelNames: ["queue"]
});

export const queueAttemptFailuresCounter = new client.Counter({
  name: "queue_job_attempt_failures_total",
  help: "Total queue job attempt failures (includes retries)",
  labelNames: ["queue"]
});

export const queueTerminalFailuresCounter = new client.Counter({
  name: "queue_job_terminal_failures_total",
  help: "Total queue jobs that exhausted retries and were sent to DLQ",
  labelNames: ["queue"]
});

export const queueRetryCounter = new client.Counter({
  name: "queue_jobs_retried_total",
  help: "Total queue retries",
  labelNames: ["queue"]
});

export const activeSocketGauge = new client.Gauge({
  name: "socket_active_connections",
  help: "Current active socket connections"
});

export const socketConnectionsCounter = new client.Counter({
  name: "socket_connections_total",
  help: "Total socket connections established"
});

export const socketDisconnectsCounter = new client.Counter({
  name: "socket_disconnects_total",
  help: "Total socket disconnections"
});

export const register = client.register;
