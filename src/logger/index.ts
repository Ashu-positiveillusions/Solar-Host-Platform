import pino from "pino";
import { config } from "../config/env";

export const logger = pino({
  name: config.appName,
  level: config.nodeEnv === "production" ? "info" : "debug",
  redact: {
    paths: ["req.headers.authorization", "token"],
    censor: "[REDACTED]"
  },
  base: undefined
});
