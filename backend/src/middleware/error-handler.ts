import type { ErrorRequestHandler, RequestHandler } from "express";
import { MongoServerError } from "mongodb";
import { ApiError } from "../utils/api-error";
import { logger } from "../config/logger";

export const notFoundHandler: RequestHandler = (request, _response, next) => {
  next(new ApiError(404, `Route ${request.method} ${request.originalUrl} not found`, "NOT_FOUND"));
};

export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  let normalized = error;
  if (error instanceof MongoServerError && error.code === 11000) {
    normalized = new ApiError(409, "A record with that unique value already exists", "DUPLICATE_RECORD");
  }
  if (!(normalized instanceof ApiError)) {
    logger.error({ err: normalized, method: request.method, url: request.originalUrl }, "Unhandled request error");
    normalized = new ApiError(500, "Internal server error", "INTERNAL_ERROR");
  }
  const apiError = normalized as ApiError;
  response.status(apiError.statusCode).json({
    success: false,
    message: apiError.message,
    code: apiError.code,
    ...(apiError.errors ? { errors: apiError.errors } : {})
  });
};
