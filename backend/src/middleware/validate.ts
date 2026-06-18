import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { ApiError } from "../utils/api-error";

type Target = "body" | "query" | "params";

export function validate(schema: ZodType, target: Target = "body"): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request[target]);
    if (!result.success) {
      return next(new ApiError(
        400,
        "Validation failed",
        "VALIDATION_ERROR",
        result.error.issues.map((issue) => ({
          field: issue.path.join(".") || target,
          message: issue.message
        }))
      ));
    }
    if (target === "query") {
      Object.defineProperty(request, "query", {
        value: result.data,
        configurable: true,
        enumerable: true,
        writable: true
      });
    } else {
      (request as unknown as Record<Target, unknown>)[target] = result.data;
    }
    next();
  };
}
