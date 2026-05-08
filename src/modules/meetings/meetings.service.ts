import { MeetingModel } from "./meeting.model";
import { meetingNotificationQueue } from "../../queues/meetingNotificationQueue";

export const meetingsService = {
  async schedule(tenantId: string, consultantId: string, hostId: string, scheduledAt: string) {
    const meeting = await MeetingModel.create({
      tenantId,
      consultantId,
      hostId,
      scheduledAt: new Date(scheduledAt),
      status: "scheduled"
    });

    await meetingNotificationQueue.add("meeting-notification", {
      tenantId,
      consultantId,
      hostId,
      scheduledAt,
      meetingId: String(meeting._id)
    });

    return meeting;
  }
};
