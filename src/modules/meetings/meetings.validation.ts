import Joi from "joi";

export const scheduleMeetingSchema = Joi.object({
  consultantId: Joi.string().required(),
  hostId: Joi.string().required(),
  scheduledAt: Joi.date().iso().required()
});
