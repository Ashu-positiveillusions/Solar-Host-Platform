import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env";
import { ApiError } from "../utils/apiError";

export const authMiddleware = (req: Request, _res: Response, next: NextFunction): void => {
  const authHeader = req.header("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    next(new ApiError(401, "Missing or invalid authorization header"));
    return;
  }

  const token = authHeader.split(" ")[1];
  try {
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload & {
      id: string;
      role: string;
    };
    req.user = payload;
    next();
  } catch {
    next(new ApiError(401, "Invalid token"));
  }
};
