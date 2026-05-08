import { connectMongo, disconnectMongo } from "./db/mongo";
import { logger } from "./logger";
import { HostModel } from "./modules/hosts/host.model";

const seedHosts = [
  {
    tenantId: "SQ_MH_INDORE",
    name: "Indore Residency A",
    location: { type: "Point" as const, coordinates: [75.8577, 22.7196] },
    rooftopArea: 1200,
    solarCapacity: 80,
    address: "Vijay Nagar, Indore"
  },
  {
    tenantId: "SQ_MH_INDORE",
    name: "Indore Residency B",
    location: { type: "Point" as const, coordinates: [75.8870, 22.7350] },
    rooftopArea: 900,
    solarCapacity: 62,
    address: "Palasia, Indore"
  },
  {
    tenantId: "SQ_KA_BANGALORE",
    name: "Bangalore Tech Park",
    location: { type: "Point" as const, coordinates: [77.5946, 12.9716] },
    rooftopArea: 2400,
    solarCapacity: 160,
    address: "MG Road, Bengaluru"
  },
  {
    tenantId: "SQ_KA_BANGALORE",
    name: "Bangalore Whitefield Block",
    location: { type: "Point" as const, coordinates: [77.7499, 12.9698] },
    rooftopArea: 1800,
    solarCapacity: 120,
    address: "Whitefield, Bengaluru"
  }
];

const run = async (): Promise<void> => {
  await connectMongo();
  await HostModel.deleteMany({});
  await HostModel.insertMany(seedHosts);
  logger.info({ totalHosts: seedHosts.length, tenants: ["SQ_MH_INDORE", "SQ_KA_BANGALORE"] }, "Seed completed");
  await disconnectMongo();
  process.exit(0);
};

run().catch(async (error) => {
  logger.error({ error }, "Seed failed");
  await disconnectMongo();
  process.exit(1);
});
