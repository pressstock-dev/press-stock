import type { RequestHandler } from "express";
import { z } from "zod";
import { ApiError } from "@anasnejmi/press-stock-contracts";

export function validateBody<T extends z.ZodType>(schema: T): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      next(ApiError.validationError({
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      }));
      return;
    }

    req.body = result.data;
    next();
  };
}
