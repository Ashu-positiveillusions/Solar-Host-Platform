import http from "http";
import { Worker } from "bullmq";
import { config } from "../config/env";
import { logger } from "../logger";
import { queueFailedCounter, queueProcessedCounter, queueRetryCounter, register } from "../metrics";
import { deadLetterQueue, MeetingNotificationJob } from "../queues/meetingNotificationQueue";
import { redis } from "../redis/client";

const worker = new Worker<MeetingNotificationJob>(
  config.queues.notification,
  async (job) => {
    const shouldFail = Math.random() < 0.2;
    if (shouldFail) {
      throw new Error("Simulated notification delivery failure");
    }

    logger.info(
      {
        queue: config.queues.notification,
        meetingId: job.data.meetingId,
        tenantId: job.data.tenantId
      },
      "Notification and webhook delivered"
    );
  },
  { connection: redis }
);

const metricsServer = http.createServer(async (req, res) => {
  if (req.url === "/metrics") {
    res.setHeader("Content-Type", register.contentType);
    res.end(await register.metrics());
    return;
  }
  res.statusCode = 404;
  res.end("Not found");
});

metricsServer.listen(config.workerMetricsPort, () => {
  logger.info({ port: config.workerMetricsPort }, "Worker metrics server listening");
});

worker.on("completed", (job) => {
  queueProcessedCounter.inc({ queue: config.queues.notification });
  logger.info({ jobId: job.id }, "Queue job processed");
});

worker.on("failed", async (job, err) => {
  queueFailedCounter.inc({ queue: config.queues.notification });
  const attemptsMade = job?.attemptsMade ?? 0;
  const attempts = job?.opts.attempts ?? 1;
  if (job && attemptsMade < attempts) {
    queueRetryCounter.inc({ queue: config.queues.notification });
  }

  logger.error(
    { jobId: job?.id, attemptsMade, attempts, error: err.message },
    "Queue job failed"
  );

  if (job && attemptsMade >= attempts) {
    await deadLetterQueue.add("meeting-notification-dlq", job.data);
    logger.error({ jobId: job.id }, "Moved job to dead letter queue");
  }
});

process.on("SIGINT", async () => {
  metricsServer.close();
  await worker.close();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  metricsServer.close();
  await worker.close();
  process.exit(0);
});
