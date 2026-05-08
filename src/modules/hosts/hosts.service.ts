import { cacheHitsCounter, cacheMissesCounter } from "../../metrics";
import { redis } from "../../redis/client";
import { hostsRepository } from "./hosts.repository";

const CACHE_TTL_SECONDS = 300;

export const hostsService = {
  async findNearby(tenantId: string, lat: number, lng: number, radius: number) {
    const cacheKey = `nearby:${tenantId}:${lat}:${lng}:${radius}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      cacheHitsCounter.inc({ feature: "nearby_hosts" });
      return JSON.parse(cached);
    }

    cacheMissesCounter.inc({ feature: "nearby_hosts" });
    const hosts = await hostsRepository.findNearby(tenantId, lng, lat, radius);
    await redis.set(cacheKey, JSON.stringify(hosts), "EX", CACHE_TTL_SECONDS);
    return hosts;
  }
};
