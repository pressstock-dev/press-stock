import type { RequestHandler } from "express";
import type { LoginRequest } from "@anasnejmi/press-stock-contracts";
import { ApiError } from "@anasnejmi/press-stock-contracts";
import {
  SESSION_COOKIE_CLEAR_OPTIONS,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
} from "../config/auth.config.js";
import {
  authenticateAndCreateSession,
  revokeSession,
} from "../services/auth.service.js";
import { sendNoContent, sendSuccess } from "../utils/response.js";

function getSessionMetadata(req: Parameters<RequestHandler>[0]) {
  return {
    ipAddress: req.ip,
    userAgent: req.get("user-agent") ?? undefined,
  };
}

export const webLoginHandler: RequestHandler = async (req, res) => {
  const credentials = req.body as LoginRequest;
  const session = await authenticateAndCreateSession(credentials, getSessionMetadata(req));

  res.cookie(SESSION_COOKIE_NAME, session.token, SESSION_COOKIE_OPTIONS);

  // Never include the raw token in the browser response body.
  return sendSuccess(res, { user: session.user });
};

export const mobileLoginHandler: RequestHandler = async (req, res) => {
  const credentials = req.body as LoginRequest;
  const session = await authenticateAndCreateSession(credentials, getSessionMetadata(req));

  // Native apps must store this token in Keychain/Keystore-backed secure storage.
  return sendSuccess(res, {
    user: session.user,
    token: session.token,
    expiresAt: session.expiresAt.toISOString(),
  });
};

export const currentUserHandler: RequestHandler = (req, res) => {
  if (!req.auth) throw ApiError.unauthorized();
  return sendSuccess(res, { user: req.auth.user });
};

export const logoutHandler: RequestHandler = async (req, res) => {
  if (!req.auth) throw ApiError.unauthorized();

  await revokeSession(req.auth.sessionId);
  res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_CLEAR_OPTIONS);

  return sendNoContent(res);
};
