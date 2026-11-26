import { z } from "zod";
import {
  ApiError,
  ApiErrorResponseSchema,
  ErrorCodes,
  ErrorMessagesMap,
  createApiSuccessResponseSchema,
} from "@anasnejmi/press-stock-contracts";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  dataSchema?: z.ZodType<T>,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(ErrorCodes.NETWORK_ERROR, ErrorMessagesMap.NETWORK_ERROR, 0);
  }

  if (response.status === 204) return undefined as T;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(ErrorCodes.PARSE_ERROR, ErrorMessagesMap.PARSE_ERROR, response.status);
  }

  const errorResult = ApiErrorResponseSchema.safeParse(payload);
  if (errorResult.success) {
    throw new ApiError(
      errorResult.data.error.code,
      errorResult.data.error.message,
      response.status,
      errorResult.data.error.details,
    );
  }

  if (!response.ok) {
    throw new ApiError(ErrorCodes.UNKNOWN_ERROR, ErrorMessagesMap.UNKNOWN_ERROR, response.status);
  }

  if (!dataSchema) {
    throw new ApiError(
      ErrorCodes.PARSE_ERROR,
      "A response schema is required for JSON API responses.",
      response.status,
    );
  }

  const successSchema = createApiSuccessResponseSchema(dataSchema);
  const parsed = successSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(
      ErrorCodes.PARSE_ERROR,
      ErrorMessagesMap.PARSE_ERROR,
      response.status,
      { issues: parsed.error.issues },
    );
  }

  return parsed.data.data;
}
