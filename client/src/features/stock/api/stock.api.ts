import { z } from "zod";
import {
  ArchiveStockItemRequestSchema,
  CreateStockItemRequestSchema,
  StockItemEventsResponseSchema,
  StockItemsListResponseSchema,
  StockItemSchema,
  UpdateStockItemDataRequestSchema,
  type ArchiveStockItemRequest,
  type CreateStockItemRequest,
  type StockItem,
  type StockItemEventsResponse,
  type StockItemsListResponse,
  type UpdateStockItemDataRequest,
} from "@anasnejmi/press-stock-contracts";

import { apiRequest } from "@/api/client";

/**
 * apiRequest still handles authentication, credentials, the common API
 * envelope and HTTP errors. We first receive its untyped data, then validate
 * it against the shared stock contract here so Zod's exact failing paths are
 * visible during development instead of a generic "invalid response" error.
 */
async function requestValidated<TSchema extends z.ZodType>(
  endpoint: string,
  init: RequestInit,
  schema: TSchema,
): Promise<z.infer<TSchema>> {
  const response = await apiRequest<unknown>(endpoint, init, z.unknown());
  const parsed = schema.safeParse(response);

  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      path: issue.path.length > 0 ? issue.path.join(".") : "<racine>",
      message: issue.message,
      code: issue.code,
    }));

    console.error("[PressStock API] Réponse incompatible avec le contrat partagé", {
      endpoint,
      issues,
    });

    const details = issues
      .map((issue) => `${issue.path}: ${issue.message}`)
      .join(" ; ");

    throw new Error(
      `La réponse du serveur est invalide pour ${endpoint}. ${details}`,
    );
  }

  return parsed.data;
}

export async function fetchActiveStockItems(): Promise<StockItemsListResponse> {
  return requestValidated(
    "/api/v1/stock-items",
    { method: "GET" },
    StockItemsListResponseSchema,
  );
}

export async function fetchArchivedStockItems(): Promise<StockItemsListResponse> {
  return requestValidated(
    "/api/v1/stock-items/archived",
    { method: "GET" },
    StockItemsListResponseSchema,
  );
}

export async function fetchStockItemEvents(): Promise<StockItemEventsResponse> {
  return requestValidated(
    "/api/v1/stock-items/history",
    { method: "GET" },
    StockItemEventsResponseSchema,
  );
}

export async function createStockItem(
  input: CreateStockItemRequest,
): Promise<StockItem> {
  const payload = CreateStockItemRequestSchema.parse(input);

  return requestValidated(
    "/api/v1/stock-items",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    StockItemSchema,
  );
}

export async function updateStockItemData(input: {
  itemId: string;
  payload: UpdateStockItemDataRequest;
}): Promise<StockItem> {
  const payload = UpdateStockItemDataRequestSchema.parse(input.payload);

  return requestValidated(
    `/api/v1/stock-items/${encodeURIComponent(input.itemId)}/data`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    StockItemSchema,
  );
}

export async function archiveStockItem(input: {
  itemId: string;
  payload: ArchiveStockItemRequest;
}): Promise<StockItem> {
  const payload = ArchiveStockItemRequestSchema.parse(input.payload);

  return requestValidated(
    `/api/v1/stock-items/${encodeURIComponent(input.itemId)}/archive`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    StockItemSchema,
  );
}

export async function restoreStockItem(itemId: string): Promise<StockItem> {
  return requestValidated(
    `/api/v1/stock-items/${encodeURIComponent(itemId)}/restore`,
    { method: "POST" },
    StockItemSchema,
  );
}
