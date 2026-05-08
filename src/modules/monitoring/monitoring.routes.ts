import { Router } from "express";
import mongoose from "mongoose";
import { register } from "../../metrics";
import { redis } from "../../redis/client";

const monitoringRouter = Router();

/**
 * @openapi
 * /metrics:
 *   get:
 *     tags: [Monitoring]
 *     summary: Prometheus metrics endpoint
 *     responses:
 *       200:
 *         description: Prometheus text metrics
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
monitoringRouter.get("/metrics", async (_req, res, next) => {
  try {
    res.setHeader("Content-Type", register.contentType);
    res.send(await register.metrics());
  } catch (error) {
    next(error);
  }
});

/**
 * @openapi
 * /health:
 *   get:
 *     tags: [Monitoring]
 *     summary: Health check for Mongo and Redis
 *     responses:
 *       200:
 *         description: All dependencies are healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *                 services:
 *                   type: object
 *                   properties:
 *                     mongo:
 *                       type: string
 *                       example: up
 *                     redis:
 *                       type: string
 *                       example: up
 *       503:
 *         description: One or more dependencies are unhealthy
 */
monitoringRouter.get("/health", async (_req, res) => {
  const mongoUp = mongoose.connection.readyState === 1;
  let redisUp = false;
  try {
    redisUp = (await redis.ping()) === "PONG";
  } catch {
    redisUp = false;
  }

  const healthy = mongoUp && redisUp;
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    services: { mongo: mongoUp ? "up" : "down", redis: redisUp ? "up" : "down" }
  });
});

export { monitoringRouter };
