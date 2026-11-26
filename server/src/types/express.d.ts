import type { AuthenticatedSession } from "../services/auth.service.js";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedSession;
    }
  }
}

export {};
