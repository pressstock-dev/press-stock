import type { Request, RequestHandler, Response } from "express";
import {
  ArchiveStockItemRequestSchema,
  CreateStockItemRequestSchema,
  UpdateStockItemDataRequestSchema,
  ApiError,
  type AuthUser,
} from "@anasnejmi/press-stock-contracts";

import {
  archiveStockItem,
  createStockItem,
  listActiveStockItems,
  listArchivedStockItems,
  listStockItemEvents,
  restoreStockItem,
  updateStockItemData,
} from "../services/stock.service.js";

/**
 * The actor is always taken from authenticated request context.
 * Never accept actor/user IDs from the request body.
 */
function getAuthenticatedUserId(req: Request): string {
  const auth = (req as Request & { auth?: { user?: AuthUser } }).auth;

  if (!auth?.user?.id) {
    throw ApiError.forbidden();
  }

  return auth.user.id;
}

function sendSuccess(res: Response, statusCode: number, data: unknown): void {
  res.status(statusCode).json({ success: true, data });
}

export const listActiveStockItemsHandler: RequestHandler = async (_req, res) => {
  const data = await listActiveStockItems();
  sendSuccess(res, 200, data);
};

export const listArchivedStockItemsHandler: RequestHandler = async (_req, res) => {
  const data = await listArchivedStockItems();
  sendSuccess(res, 200, data);
};

export const listStockItemEventsHandler: RequestHandler = async (_req, res) => {
  const data = await listStockItemEvents();
  sendSuccess(res, 200, data);
};

export const createStockItemHandler: RequestHandler = async (req, res) => {
  const actorId = getAuthenticatedUserId(req);
  const input = CreateStockItemRequestSchema.parse(req.body);
  const data = await createStockItem(actorId, input);
  sendSuccess(res, 201, data);
};

/** PATCH /api/v1/stock-items/:id/data */
export const updateStockItemDataHandler: RequestHandler = async (req, res) => {
  const actorId = getAuthenticatedUserId(req);
  const input = UpdateStockItemDataRequestSchema.parse(req.body);
  const data = await updateStockItemData(actorId, req.params.id as string, input);
  sendSuccess(res, 200, data);
};

/** POST /api/v1/stock-items/:id/archive */
export const archiveStockItemHandler: RequestHandler = async (req, res) => {
  const actorId = getAuthenticatedUserId(req);
  const input = ArchiveStockItemRequestSchema.parse(req.body);
  const data = await archiveStockItem(actorId, req.params.id as string, input);
  sendSuccess(res, 200, data);
};

/** POST /api/v1/stock-items/:id/restore */
export const restoreStockItemHandler: RequestHandler = async (req, res) => {
  const actorId = getAuthenticatedUserId(req);
  const data = await restoreStockItem(actorId, req.params.id as string);
  sendSuccess(res, 200, data);
};
