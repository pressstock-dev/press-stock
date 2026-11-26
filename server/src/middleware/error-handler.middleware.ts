import type { ErrorRequestHandler } from "express";
import {
  ApiError,
  ErrorCodes,
  ErrorMessagesMap,
} from "@anasnejmi/press-stock-contracts";
import { sendError } from "../utils/response.js";
import { logger } from "../config/logger.js";

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ApiError) {
    sendError(res, error.code, error.message, error.details, error.statusCode);
    return;
  }

  // Malformed JSON sent by a client.
  if (error instanceof SyntaxError && "body" in error) {
    sendError(res, ErrorCodes.VALIDATION_ERROR, ErrorMessagesMap.VALIDATION_ERROR, undefined, 400);
    return;
  }

  logger.error({ err: error }, "Unhandled request error");
  sendError(res, ErrorCodes.INTERNAL_SERVER_ERROR);
};
