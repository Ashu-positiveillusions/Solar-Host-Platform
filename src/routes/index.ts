import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes";
import { hostsRouter } from "../modules/hosts/hosts.routes";
import { meetingsRouter } from "../modules/meetings/meetings.routes";
import { apiRateLimiter } from "../middleware/rateLimiter";
import { authMiddleware } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { nearbyHostsSchema } from "../modules/hosts/hosts.validation";
import { hostsController } from "../modules/hosts/hosts.controller";

const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/hosts", hostsRouter);
apiRouter.use("/meetings", meetingsRouter);

/**
 * @openapi
 * /api/nearby-hosts:
 *   get:
 *     tags: [Hosts]
 *     summary: Assignment-compatible alias for nearby host discovery
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-tenant-id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: lat
 *         required: true
 *         schema:
 *           type: number
 *       - in: query
 *         name: lng
 *         required: true
 *         schema:
 *           type: number
 *       - in: query
 *         name: radius
 *         required: true
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: Nearby hosts list
 *       400:
 *         description: Invalid query parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Missing or invalid JWT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UnauthorizedResponse'
 *       429:
 *         description: Rate limit exceeded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TooManyRequestsResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
apiRouter.get("/nearby-hosts", apiRateLimiter, authMiddleware, validate({ query: nearbyHostsSchema }), hostsController.nearby);

export { apiRouter };
