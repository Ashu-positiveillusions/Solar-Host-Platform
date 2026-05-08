import { Request, Response } from "express";
import { authService } from "./auth.service";

export const authController = {
  login(req: Request, res: Response): void {
    const { email, password } = req.body as { email: string; password: string };
    const token = authService.login(email, password, req.tenantId);
    res.status(200).json({ token });
  }
};
