import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { config } from "../config/env";
import { redis } from "../redis/client";

export const apiRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMax,
  store: new RedisStore({
    sendCommand: async (...args: string[]) => {
      const [command, ...commandArgs] = args;
      return redis.call(command, ...commandArgs) as unknown as Promise<any>;
    }
  }),
  // Tenant-aware keying prevents one tenant from consuming another tenant's quota.
  keyGenerator: (req) => `${req.tenantId || "unknown-tenant"}:${req.ip}`,
  standardHeaders: true,
  legacyHeaders: false
});
