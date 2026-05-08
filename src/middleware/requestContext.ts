import { NextFunction, Request, Response } from "express";
import pinoHttp from "pino-http";
import { v4 as uuidv4 } from "uuid";
import { logger } from "../logger";
import { ApiError } from "../utils/apiError";

const httpLogger = pinoHttp({
  logger,
  customProps: (req) => ({
    requestId: (req as Request).requestId,
    tenantId: (req as Request).tenantId,
    method: req.method,
    endpoint: req.url
  })
});

export const requestContextMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  req.requestId = req.header("x-request-id") || uuidv4();
  httpLogger(req, res);
  res.setHeader("x-request-id", req.requestId);
  next();
};

export const tenantMiddleware = (req: Request, _res: Response, next: NextFunction): void => {
  const tenantId = req.header("x-tenant-id");
  if (!tenantId) {
    next(new ApiError(400, "Missing required x-tenant-id header"));
    return;
  }
  req.tenantId = tenantId;
  next();
};
