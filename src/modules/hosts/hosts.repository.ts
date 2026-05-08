import { HostModel, IHost } from "./host.model";
import mongoose from "mongoose";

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
  },

  async findByIdsForTenant(tenantId: string, ids: string[]): Promise<IHost[]> {
    const objectIds = ids
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (objectIds.length === 0) {
      return [];
    }

    return HostModel.find({ tenantId, _id: { $in: objectIds } }).lean().exec();
  },

  async findAllByTenant(tenantId: string): Promise<IHost[]> {
    return HostModel.find({ tenantId }).lean().exec();
  }
};
