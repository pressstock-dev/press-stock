import { Router } from "express";
import {
  ArchiveStockItemRequestSchema,
  CreateStockItemRequestSchema,
  UpdateStockItemDataRequestSchema,
} from "@anasnejmi/press-stock-contracts";

import {
  archiveStockItemHandler,
  createStockItemHandler,
  listActiveStockItemsHandler,
  listArchivedStockItemsHandler,
  listStockItemEventsHandler,
  restoreStockItemHandler,
  updateStockItemDataHandler,
} from "../controllers/stock.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate-body.middleware.js";

const router = Router();

// Protect the entire stock API, including all read endpoints.
router.use(requireAuth);

// Static list routes come before item mutation routes for clarity.
router.get("/", listActiveStockItemsHandler);
router.get("/archived", listArchivedStockItemsHandler);
router.get("/history", listStockItemEventsHandler);

router.post(
  "/",
  validateBody(CreateStockItemRequestSchema),
  createStockItemHandler,
);

router.patch(
  "/:id/data",
  validateBody(UpdateStockItemDataRequestSchema),
  updateStockItemDataHandler,
);

router.post(
  "/:id/archive",
  validateBody(ArchiveStockItemRequestSchema),
  archiveStockItemHandler,
);

router.post("/:id/restore", restoreStockItemHandler);

export default router;
