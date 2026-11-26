import type { RequestHandler } from "express";
import { ApiError } from "@anasnejmi/press-stock-contracts";
import { SESSION_COOKIE_NAME } from "../config/auth.config.js";
import { findSessionByToken } from "../services/auth.service.js";

function readBearerToken(header: string | undefined): string | null | undefined {
  if (header === undefined) return undefined;

  const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(header);
  return match?.[1] ?? null;
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const authorization = req.get("authorization");
  const bearerToken = readBearerToken(authorization);

  if (bearerToken === null) {
    next(ApiError.unauthorized());
    return;
  }

  const transport = bearerToken ? "bearer" : "cookie";
  const token = bearerToken ?? req.cookies?.[SESSION_COOKIE_NAME];

  if (typeof token !== "string") {
    next(ApiError.unauthorized());
    return;
  }

  const session = await findSessionByToken(token, transport);

  if (!session) {
    next(ApiError.unauthorized());
    return;
  }

  req.auth = session;
  next();
};
