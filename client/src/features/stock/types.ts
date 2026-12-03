import type {
  ArchiveStockItemRequest,
  CreateStockItemRequest,
  StockActorSummary,
  StockItem as SharedStockItem,
} from "@anasnejmi/press-stock-contracts";

/**
 * The contract DTO is the source of truth. coverTone is only a backward-
 * compatible presentation field for the existing cover/table component.
 */
export type StockItem = SharedStockItem & { coverTone?: string };
export type StockEmployee = StockActorSummary;

// Compatibility aliases for any existing feature component that still imports
// these names. They point to package types; they do not define new schemas.
export type StockItemFormValues = CreateStockItemRequest;
export type ArchiveStockItemFormValues = ArchiveStockItemRequest;
