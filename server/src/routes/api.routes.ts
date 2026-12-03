import { Router } from "express";

import authRouter from "./auth.routes.js";
import stockRouter from "./stock.routes.js";

const router = Router();

router.use("/auth", authRouter);
router.use("/stock-items", stockRouter);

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
