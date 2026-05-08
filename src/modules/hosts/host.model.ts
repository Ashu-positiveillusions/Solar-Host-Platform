import mongoose, { Schema } from "mongoose";

export interface IHost {
  tenantId: string;
  name: string;
  location: {
    type: "Point";
    coordinates: [number, number];
  };
  rooftopArea: number;
  solarCapacity: number;
  address: string;
  createdAt: Date;
}

const hostSchema = new Schema<IHost>(
  {
    tenantId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    location: {
      type: { type: String, enum: ["Point"], required: true },
      coordinates: { type: [Number], required: true }
    },
    rooftopArea: { type: Number, required: true },
    solarCapacity: { type: Number, required: true },
    address: { type: String, required: true }
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

hostSchema.index({ location: "2dsphere" });

export const HostModel = mongoose.model<IHost>("Host", hostSchema);
