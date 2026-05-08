import { cacheHitsCounter, cacheMissesCounter } from "../../metrics";
import { redis } from "../../redis/client";
import { hostsRepository } from "./hosts.repository";
import geohash from "ngeohash";
import { IHost } from "./host.model";

const CACHE_TTL_SECONDS = 300;
const GEO_INDEX_KEY_PREFIX = "geo:hosts";

type RedisGeoResult = [member: string, distance: string];

export const hostsService = {
  async findNearby(tenantId: string, lat: number, lng: number, radius: number) {
    // Coarse geohash bucket keeps cache cardinality stable for nearby coordinates.
    const precision = 6;
    const areaHash = geohash.encode(lat, lng, precision);
    const cacheKey = `nearby:${tenantId}:${areaHash}:${radius}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      cacheHitsCounter.inc({ feature: "nearby_hosts" });
      return JSON.parse(cached);
    }

    cacheMissesCounter.inc({ feature: "nearby_hosts" });
    // Redis GEO index gives a fast first-pass candidate set; Mongo remains source of truth.
    const hostsFromRedisGeo = await this.findUsingRedisGeoIndex(tenantId, lat, lng, radius);
    const hosts =
      hostsFromRedisGeo.length > 0 ? hostsFromRedisGeo : await hostsRepository.findNearby(tenantId, lng, lat, radius);

    await redis.set(cacheKey, JSON.stringify(hosts), "EX", CACHE_TTL_SECONDS);
    return hosts;
  },

  async indexHostGeo(tenantId: string, hostId: string, lng: number, lat: number): Promise<void> {
    const indexKey = `${GEO_INDEX_KEY_PREFIX}:${tenantId}`;
    await redis.geoadd(indexKey, lng, lat, hostId);
  },

  async bulkRebuildGeoIndex(tenantId: string): Promise<void> {
    const indexKey = `${GEO_INDEX_KEY_PREFIX}:${tenantId}`;
    await redis.del(indexKey);
    const hosts = await hostsRepository.findAllByTenant(tenantId);
    if (hosts.length === 0) {
      return;
    }

    const args: Array<string | number> = [];
    for (const host of hosts) {
      args.push(host.location.coordinates[0], host.location.coordinates[1], String((host as IHost & { _id: unknown })._id));
    }
    await redis.geoadd(indexKey, ...args);
  },

  async findUsingRedisGeoIndex(tenantId: string, lat: number, lng: number, radius: number): Promise<IHost[]> {
    const indexKey = `${GEO_INDEX_KEY_PREFIX}:${tenantId}`;
    // Query by radius in meters to match API contract.
    const geoResults = (await redis.geosearch(
      indexKey,
      "FROMLONLAT",
      lng,
      lat,
      "BYRADIUS",
      radius,
      "m",
      "WITHDIST",
      "COUNT",
      200
    )) as RedisGeoResult[];

    if (!geoResults.length) {
      return [];
    }

    const idsByDistance = geoResults.map(([id]) => id);
    const hosts = await hostsRepository.findByIdsForTenant(tenantId, idsByDistance);
    // Preserve distance order returned by Redis GEO query.
    const hostById = new Map(hosts.map((host) => [String((host as IHost & { _id: unknown })._id), host]));
    return idsByDistance.map((id) => hostById.get(id)).filter((host): host is IHost => Boolean(host));
  }
};
