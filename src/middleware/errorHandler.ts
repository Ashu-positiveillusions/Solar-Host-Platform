import { NextFunction, Request, Response } from "express";
import { logger } from "../logger";
import { errorCounter, requestCounter, requestLatency } from "../metrics";
import { ApiError } from "../utils/apiError";

export const errorHandler = (
  err: Error | ApiError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  const path = req.route?.path || req.path;

  errorCounter.inc({ route: path, status_code: String(statusCode) });
  requestCounter.inc({ method: req.method, route: path, status_code: String(statusCode) });

  const startAt = (req as Request & { _startAt?: [number, number] })._startAt;
  if (startAt) {
    const diff = process.hrtime(startAt);
    const latencyMs = diff[0] * 1000 + diff[1] / 1e6;
    requestLatency.observe({ method: req.method, route: path, status_code: String(statusCode) }, latencyMs);
  }

  logger.error(
    {
      requestId: req.requestId,
      tenantId: req.tenantId,
      method: req.method,
      endpoint: req.originalUrl,
      statusCode,
      error: err.message
    },
    "Request failed"
  );

  res.status(statusCode).json({
    message: err.message || "Internal Server Error",
    requestId: req.requestId,
    ...(err instanceof ApiError ? { details: err.details } : {})
  });
};
