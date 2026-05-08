import { connectMongo, disconnectMongo } from "./db/mongo";
import { logger } from "./logger";
import { HostModel } from "./modules/hosts/host.model";
import { hostsService } from "./modules/hosts/hosts.service";
import { redis } from "./redis/client";

type SeedOptions = {
  totalPerTenant: number;
};

const TENANT_CENTERS = [
  { tenantId: "SQ_KA_BANGALORE", city: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { tenantId: "SQ_MH_INDORE", city: "Indore", lat: 22.7196, lng: 75.8577 }
];

const randomInRange = (min: number, max: number): number => Math.random() * (max - min) + min;

const generateHosts = (options: SeedOptions) => {
  const hosts = [];
  for (const center of TENANT_CENTERS) {
    for (let i = 0; i < options.totalPerTenant; i += 1) {
      const latOffset = randomInRange(-0.2, 0.2);
      const lngOffset = randomInRange(-0.2, 0.2);
      const rooftopArea = Math.round(randomInRange(600, 4000));
      const solarCapacity = Math.round(rooftopArea * randomInRange(0.04, 0.09));

      hosts.push({
        tenantId: center.tenantId,
        name: `${center.city} Host ${i + 1}`,
        location: {
          type: "Point" as const,
          coordinates: [Number((center.lng + lngOffset).toFixed(6)), Number((center.lat + latOffset).toFixed(6))]
        },
        rooftopArea,
        solarCapacity,
        address: `Sector ${Math.floor(randomInRange(1, 99))}, ${center.city}`
      });
    }
  }
  return hosts;
};

const run = async (): Promise<void> => {
  const totalPerTenant = Number(process.env.SEED_PER_TENANT || 1000);
  await connectMongo();

  const hosts = generateHosts({ totalPerTenant });
  await HostModel.deleteMany({});
  const insertedHosts = await HostModel.insertMany(hosts);

  for (const host of insertedHosts) {
    await hostsService.indexHostGeo(
      host.tenantId,
      String(host._id),
      host.location.coordinates[0],
      host.location.coordinates[1]
    );
  }

  logger.info(
    {
      totalHosts: insertedHosts.length,
      totalPerTenant,
      tenantIds: TENANT_CENTERS.map((item) => item.tenantId)
    },
    "Large seed completed and geo indexes populated"
  );

  await redis.quit();
  await disconnectMongo();
  process.exit(0);
};

run().catch(async (error) => {
  logger.error({ error }, "Large seed failed");
  await redis.quit();
  await disconnectMongo();
  process.exit(1);
});
