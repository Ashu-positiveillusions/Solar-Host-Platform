import { Server, Socket } from "socket.io";
import { activeSocketGauge, socketConnectionsCounter, socketDisconnectsCounter } from "../../metrics";
import { redis } from "../../redis/client";

const LOCATION_TTL_SECONDS = 300;

type LocationPayload = {
  consultantId: string;
  lat: number;
  lng: number;
  timestamp: string;
};

export const registerGpsEvents = (io: Server): void => {
  io.on("connection", (socket: Socket) => {
    activeSocketGauge.inc();
    socketConnectionsCounter.inc();

    socket.on("consultant:location:update", async (payload: LocationPayload) => {
      const key = `consultant:${payload.consultantId}:location`;
      await redis.set(key, JSON.stringify(payload), "EX", LOCATION_TTL_SECONDS);
    });

    socket.on("disconnect", () => {
      activeSocketGauge.dec();
      socketDisconnectsCounter.inc();
    });
  });
};
