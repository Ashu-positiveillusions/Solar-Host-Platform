import { HostModel, IHost } from "./host.model";

export const hostsRepository = {
  async findNearby(tenantId: string, lng: number, lat: number, radius: number): Promise<IHost[]> {
    return HostModel.find({
      tenantId,
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [lng, lat] },
          $maxDistance: radius
        }
      }
    })
      .lean()
      .exec();
  }
};
