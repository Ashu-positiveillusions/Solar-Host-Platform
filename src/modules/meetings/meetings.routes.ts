import { Router } from "express";
import { authMiddleware } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { meetingsController } from "./meetings.controller";
import { scheduleMeetingSchema } from "./meetings.validation";

const meetingsRouter = Router();

/**
 * @openapi
 * /api/meetings/schedule:
 *   post:
 *     tags: [Meetings]
 *     summary: Schedule meeting and enqueue notification
 *     security:
 *       - bearerAuth: []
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
 *             required: [consultantId, hostId, scheduledAt]
 *             properties:
 *               consultantId:
 *                 type: string
 *               hostId:
 *                 type: string
 *               scheduledAt:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       202:
 *         description: Accepted
 *       400:
 *         description: Invalid payload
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
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
meetingsRouter.post("/schedule", authMiddleware, validate({ body: scheduleMeetingSchema }), meetingsController.schedule);

export { meetingsRouter };
