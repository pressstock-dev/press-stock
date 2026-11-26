import type { CookieOptions } from "express";
import { env } from "./env.js";

export const SESSION_COOKIE_NAME =
  env.NODE_ENV === "production"
    ? "__Host-press_stock_session"
    : "press_stock_session";

export const SESSION_TTL_MS = env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

export const SESSION_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_TTL_MS,
};

export const SESSION_COOKIE_CLEAR_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};
