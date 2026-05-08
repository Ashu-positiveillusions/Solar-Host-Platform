import { Router } from "express";
import { authMiddleware } from "../../middleware/auth";
import { apiRateLimiter } from "../../middleware/rateLimiter";
import { validate } from "../../middleware/validate";
import { hostsController } from "./hosts.controller";
import { nearbyHostsSchema } from "./hosts.validation";

const hostsRouter = Router();

/**
 * @openapi
 * /api/hosts/nearby:
 *   get:
 *     tags: [Hosts]
 *     summary: Find nearby solar hosts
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
hostsRouter.get("/nearby", apiRateLimiter, authMiddleware, validate({ query: nearbyHostsSchema }), hostsController.nearby);

export { hostsRouter };
