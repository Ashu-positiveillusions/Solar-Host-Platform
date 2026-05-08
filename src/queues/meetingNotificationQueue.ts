import { Queue } from "bullmq";
import { config } from "../config/env";
import { redis } from "../redis/client";

export type MeetingNotificationJob = {
  tenantId: string;
  consultantId: string;
  hostId: string;
  scheduledAt: string;
  meetingId: string;
};

export const meetingNotificationQueue = new Queue<MeetingNotificationJob>(config.queues.notification, {
  connection: redis,
  defaultJobOptions: {
    attempts: 5,
    backoff: { type: "exponential", delay: 1000 },
    removeOnComplete: true,
    removeOnFail: false
  }
});

export const deadLetterQueue = new Queue<MeetingNotificationJob>(config.queues.dlq, {
  connection: redis
});
