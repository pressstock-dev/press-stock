import { Router } from "express";
import authRouter from "./auth.routes.js";

const router = Router();

router.use("/auth", authRouter);

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "ok",
      service: "press-stock-api",
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
