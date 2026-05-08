import http from "http";
import { app } from "./app";
import { config } from "./config/env";
import { connectMongo, disconnectMongo } from "./db/mongo";
import { logger } from "./logger";
import { redis } from "./redis/client";
import { setupSocketServer } from "./sockets";

const bootstrap = async (): Promise<void> => {
  await connectMongo();
  await redis.ping();

  const server = http.createServer(app);
  setupSocketServer(server);

  server.listen(config.port, () => {
    logger.info({ port: config.port, env: config.nodeEnv }, "HTTP server started");
  });

  const gracefulShutdown = async (): Promise<void> => {
    logger.info("Shutting down gracefully");
    server.close(async () => {
      await redis.quit();
      await disconnectMongo();
      process.exit(0);
    });
  };

  process.on("SIGINT", gracefulShutdown);
  process.on("SIGTERM", gracefulShutdown);
};

bootstrap().catch((error) => {
  logger.error({ error }, "Failed to bootstrap application");
  process.exit(1);
});
