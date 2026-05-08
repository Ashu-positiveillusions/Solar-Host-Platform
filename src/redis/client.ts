import IORedis from "ioredis";
import { config } from "../config/env";

export const redis = new IORedis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password || undefined,
  db: config.redis.db,
  maxRetriesPerRequest: null
});
