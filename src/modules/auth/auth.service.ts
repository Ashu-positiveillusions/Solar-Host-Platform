import jwt from "jsonwebtoken";
import { config } from "../../config/env";
import { ApiError } from "../../utils/apiError";

const mockUsers = [
  { id: "consultant-1", email: "consultant@solar.com", password: "Password@123", role: "consultant" }
];

export const authService = {
  login(email: string, password: string, tenantId: string): string {
    const user = mockUsers.find((item) => item.email === email && item.password === password);
    if (!user) {
      throw new ApiError(401, "Invalid credentials");
    }
    const signOptions: jwt.SignOptions = { expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"] };
    return jwt.sign({ id: user.id, email: user.email, role: user.role, tenantId }, config.jwtSecret, {
      ...signOptions
    });
  }
};
