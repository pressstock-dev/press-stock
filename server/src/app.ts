import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import apiRouter from "./routes/api.routes.js";
import { routeNotFoundHandler } from "./middleware/route-not-found.middleware.js";
import { errorHandler } from "./middleware/error-handler.middleware.js";

const app = express();

if (env.TRUST_PROXY_HOPS > 0) {
  app.set("trust proxy", env.TRUST_PROXY_HOPS);
}

app.use(pinoHttp({ logger }));
app.use(helmet());
app.use(cors({
  origin: env.FRONTEND_ORIGIN,
  credentials: true,
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());

app.use("/api/v1", apiRouter);
app.use(routeNotFoundHandler);
app.use(errorHandler);

export default app;
