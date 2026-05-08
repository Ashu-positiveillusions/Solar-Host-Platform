import { Router } from "express";
import { validate } from "../../middleware/validate";
import { authController } from "./auth.controller";
import { loginSchema } from "./auth.validation";

const authRouter = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login consultant with mock credentials
 *     parameters:
 *       - in: header
 *         name: x-tenant-id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: JWT token
 */
authRouter.post("/login", validate({ body: loginSchema }), authController.login);

export { authRouter };
