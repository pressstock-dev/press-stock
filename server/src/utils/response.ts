import type { Response } from "express";
import type {
  ApiSuccessResponse,
  ErrorCode,
  ErrorDetails,
} from "@anasnejmi/press-stock-contracts";
import { ErrorStatusMap, ErrorMessagesMap } from "@anasnejmi/press-stock-contracts";

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
): Response<ApiSuccessResponse<T>> {
  return res.status(statusCode).json({
    success: true,
    data,
  });
}

export function sendCreated<T>(res: Response, data: T): Response<ApiSuccessResponse<T>> {
  return sendSuccess(res, data, 201);
}

export function sendError(
  res: Response,
  code: ErrorCode,
  message: string = ErrorMessagesMap[code],
  details?: ErrorDetails,
  statusCodeOverride?: number,
) {
  const statusCode = statusCodeOverride ?? ErrorStatusMap[code] ?? 500;

  return res.status(statusCode).json({
    success: false as const,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}

export function sendNoContent(res: Response): Response {
  return res.status(204).end();
}
