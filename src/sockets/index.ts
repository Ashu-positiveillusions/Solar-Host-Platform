import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { config } from "../config/env";
import { registerGpsEvents } from "../modules/gps/gps.socket";

export const setupSocketServer = (server: HttpServer): Server => {
  const io = new Server(server, {
    cors: {
      origin: config.corsOrigin === "*" ? true : config.corsOrigin,
      methods: ["GET", "POST"]
    }
  });

  registerGpsEvents(io);
  return io;
};
