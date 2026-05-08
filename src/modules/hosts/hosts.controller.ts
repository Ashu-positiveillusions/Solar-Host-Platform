import { Request, Response } from "express";
import { hostsService } from "./hosts.service";

export const hostsController = {
  async nearby(req: Request, res: Response): Promise<void> {
    const { lat, lng, radius } = req.query as unknown as { lat: number; lng: number; radius: number };
    const hosts = await hostsService.findNearby(req.tenantId, Number(lat), Number(lng), Number(radius));
    res.status(200).json({ data: hosts });
  }
};
