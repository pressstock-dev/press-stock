import { Router } from "express";
import { LoginRequestSchema } from "@anasnejmi/press-stock-contracts";
import {
  currentUserHandler,
  logoutHandler,
  mobileLoginHandler,
  webLoginHandler,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { loginRateLimiter } from "../middleware/rate-limit.middleware.js";
import { validateBody } from "../middleware/validate-body.middleware.js";
import { env } from "../config/env.js";
import { ApiError } from "@anasnejmi/press-stock-contracts";
import type { RequestHandler } from "express";

const router = Router();

// Cookie-authenticated browser mutations must originate from our frontend.
const requireTrustedOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get("origin");
  if (origin !== env.FRONTEND_ORIGIN) {
    next(ApiError.forbidden());
    return;
  }
  next();
};

router.post(
  "/login",
  requireTrustedOrigin,
  loginRateLimiter,
  validateBody(LoginRequestSchema),
  webLoginHandler,
);

// Native login does not use browser cookies. Its token is returned in the response body.
router.post(
  "/mobile/login",
  loginRateLimiter,
  validateBody(LoginRequestSchema),
  mobileLoginHandler,
);

router.get("/me", requireAuth, currentUserHandler);

router.post(
  "/logout",
  (req, _res, next) => {
    // Bearer tokens are explicitly supplied by native clients and are not CSRF ambient credentials.
    if (req.get("authorization")?.startsWith("Bearer ")) {
      next();
      return;
    }
    if (req.get("origin") !== env.FRONTEND_ORIGIN) {
      next(ApiError.forbidden());
      return;
    }
    next();
  },
  requireAuth,
  logoutHandler,
);

export default router;
