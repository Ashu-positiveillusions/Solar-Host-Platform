import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { config } from "./config/env";
import { apiRouter } from "./routes";
import { monitoringRouter } from "./modules/monitoring/monitoring.routes";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFound";
import { requestContextMiddleware, tenantMiddleware } from "./middleware/requestContext";
import { sanitizeMiddleware } from "./middleware/sanitize";
import { swaggerSpec } from "./docs/swagger";
import { requestCounter, requestLatency } from "./metrics";

const app = express();

app.use(helmet());
app.use(cors({ origin: config.corsOrigin === "*" ? true : config.corsOrigin }));
app.use(express.json({ limit: "1mb" }));
app.use(sanitizeMiddleware);
app.use(requestContextMiddleware);

app.use((req: Request, res: Response, next: NextFunction) => {
  const start = process.hrtime();
  res.on("finish", () => {
    const diff = process.hrtime(start);
    const latencyMs = diff[0] * 1000 + diff[1] / 1e6;
    const route = req.route?.path || req.path;
    requestCounter.inc({ method: req.method, route, status_code: String(res.statusCode) });
    requestLatency.observe({ method: req.method, route, status_code: String(res.statusCode) }, latencyMs);
  });
  next();
});

app.use("/", monitoringRouter);
app.use(config.swaggerPath, swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api", tenantMiddleware, apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
