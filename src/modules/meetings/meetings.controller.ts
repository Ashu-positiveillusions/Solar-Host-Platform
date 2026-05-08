import { Request, Response } from "express";
import { meetingsService } from "./meetings.service";

export const meetingsController = {
  async schedule(req: Request, res: Response): Promise<void> {
    const { consultantId, hostId, scheduledAt } = req.body as {
      consultantId: string;
      hostId: string;
      scheduledAt: string;
    };
    const meeting = await meetingsService.schedule(req.tenantId, consultantId, hostId, scheduledAt);
    res.status(202).json({
      message: "Meeting scheduled. Notification queued for async processing.",
      meetingId: meeting._id
    });
  }
};
