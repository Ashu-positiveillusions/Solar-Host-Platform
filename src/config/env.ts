import dotenv from "dotenv";
import Joi from "joi";

dotenv.config();

const envSchema = Joi.object({
  NODE_ENV: Joi.string().valid("development", "test", "production").default("development"),
  APP_NAME: Joi.string().default("solar-host-platform"),
  PORT: Joi.number().default(4000),
  JWT_SECRET: Joi.string().min(16).required(),
  JWT_EXPIRES_IN: Joi.string().default("8h"),
  CORS_ORIGIN: Joi.string().default("*"),
  RATE_LIMIT_WINDOW_MS: Joi.number().default(60000),
  RATE_LIMIT_MAX: Joi.number().default(120),
  MONGO_URI: Joi.string().required(),
  REDIS_HOST: Joi.string().required(),
  REDIS_PORT: Joi.number().required(),
  REDIS_PASSWORD: Joi.string().allow("").optional(),
  REDIS_DB: Joi.number().default(0),
  METRICS_PATH: Joi.string().default("/metrics"),
  WORKER_METRICS_PORT: Joi.number().default(4001),
  SWAGGER_PATH: Joi.string().default("/docs"),
  BULLMQ_NOTIFICATION_QUEUE: Joi.string().default("meeting-notification-queue"),
  BULLMQ_DLQ: Joi.string().default("meeting-notification-dlq")
})
  .unknown()
  .required();

const { value, error } = envSchema.validate(process.env, { abortEarly: false });
if (error) {
  throw new Error(`Environment validation failed: ${error.message}`);
}

export const config = {
  nodeEnv: value.NODE_ENV as string,
  appName: value.APP_NAME as string,
  port: value.PORT as number,
  jwtSecret: value.JWT_SECRET as string,
  jwtExpiresIn: value.JWT_EXPIRES_IN as string,
  corsOrigin: value.CORS_ORIGIN as string,
  rateLimitWindowMs: value.RATE_LIMIT_WINDOW_MS as number,
  rateLimitMax: value.RATE_LIMIT_MAX as number,
  mongoUri: value.MONGO_URI as string,
  redis: {
    host: value.REDIS_HOST as string,
    port: value.REDIS_PORT as number,
    password: value.REDIS_PASSWORD as string | undefined,
    db: value.REDIS_DB as number
  },
  metricsPath: value.METRICS_PATH as string,
  workerMetricsPort: value.WORKER_METRICS_PORT as number,
  swaggerPath: value.SWAGGER_PATH as string,
  queues: {
    notification: value.BULLMQ_NOTIFICATION_QUEUE as string,
    dlq: value.BULLMQ_DLQ as string
  }
};
