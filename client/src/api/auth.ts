import {
  ApiError,
  CurrentUserResponseSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  type LoginRequest,
} from "@anasnejmi/press-stock-contracts";
import { apiRequest } from "./client.js";

export async function fetchCurrentUser() {
  try {
    const response = await apiRequest(
      "/api/v1/auth/me",
      { method: "GET" },
      CurrentUserResponseSchema,
    );
    return response.user;
  } catch (error) {
    if (ApiError.isUnauthorized(error)) return null;
    throw error;
  }
}

export async function login(payload: LoginRequest) {
  return apiRequest(
    "/api/v1/auth/login",
    {
      method: "POST",
      body: JSON.stringify(LoginRequestSchema.parse(payload)),
    },
    LoginResponseSchema,
  );
}

export async function logout(): Promise<void> {
  await apiRequest<void>("/api/v1/auth/logout", {
    method: "POST",
  });
}
