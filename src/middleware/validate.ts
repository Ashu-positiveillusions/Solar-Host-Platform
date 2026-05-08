import { NextFunction, Request, Response } from "express";
import { ObjectSchema } from "joi";
import { ApiError } from "../utils/apiError";

type ValidationSchemas = {
  body?: ObjectSchema;
  query?: ObjectSchema;
};

export const validate = (schemas: ValidationSchemas) => (req: Request, _res: Response, next: NextFunction): void => {
  if (schemas.body) {
    const { error, value } = schemas.body.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      next(new ApiError(400, "Invalid request body", error.details));
      return;
    }
    req.body = value;
  }

  if (schemas.query) {
    const { error, value } = schemas.query.validate(req.query, { abortEarly: false, stripUnknown: true });
    if (error) {
      next(new ApiError(400, "Invalid query parameters", error.details));
      return;
    }
    req.query = value as Request["query"];
  }

  next();
};
