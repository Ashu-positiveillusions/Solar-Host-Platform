import mongoose from "mongoose";
import { config } from "../config/env";
import { logger } from "../logger";

export const connectMongo = async (): Promise<void> => {
  await mongoose.connect(config.mongoUri);
  logger.info({ mongoUri: config.mongoUri }, "MongoDB connected");
};

export const disconnectMongo = async (): Promise<void> => {
  await mongoose.disconnect();
};
