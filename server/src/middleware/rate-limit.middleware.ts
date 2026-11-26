import { rateLimit } from "express-rate-limit";
import { ErrorCodes, ErrorMessagesMap } from "@anasnejmi/press-stock-contracts";

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  // Successful logins do not consume the failed-attempt allowance.
  skipSuccessfulRequests: true,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: ErrorCodes.TOO_MANY_REQUESTS,
        message: ErrorMessagesMap.TOO_MANY_REQUESTS,
      },
    });
  },
});
