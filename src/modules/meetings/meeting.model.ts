import mongoose, { Schema } from "mongoose";

export interface IMeeting {
  tenantId: string;
  consultantId: string;
  hostId: string;
  scheduledAt: Date;
  status: "scheduled";
  createdAt: Date;
}

const meetingSchema = new Schema<IMeeting>(
  {
    tenantId: { type: String, required: true, index: true },
    consultantId: { type: String, required: true },
    hostId: { type: String, required: true },
    scheduledAt: { type: Date, required: true },
    status: { type: String, enum: ["scheduled"], default: "scheduled" }
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export const MeetingModel = mongoose.model<IMeeting>("Meeting", meetingSchema);
