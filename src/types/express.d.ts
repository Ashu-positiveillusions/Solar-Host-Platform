import type { JwtPayload } from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      tenantId: string;
      user?: JwtPayload & { id: string; role: string };
    }
  }
}

export {};
