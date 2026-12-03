import type { StockItemEvent } from "@anasnejmi/press-stock-contracts";

export type EventChangeField = "reference" | "title" | "category" | "quantity";

export interface EventChangeEntry {
  field: EventChangeField;
  label: string;
  before: string;
  after: string;
}

function formatCategory(value: string | null): string {
  return value?.trim() || "Sans catégorie";
}

/**
 * Returns only genuine field-level differences from DATA_MODIFIED events.
 * CREATED, ARCHIVED and RESTORED have their own operation details and do not
 * populate either the table's Changes cell or this list.
 */
export function getEventChangeEntries(event: StockItemEvent): EventChangeEntry[] {
  if (event.type !== "DATA_MODIFIED") return [];

  const changes: EventChangeEntry[] = [];

  if (
    event.referenceBefore !== null &&
    event.referenceBefore !== undefined &&
    event.referenceAfter !== null &&
    event.referenceAfter !== undefined &&
    event.referenceBefore !== event.referenceAfter
  ) {
    changes.push({
      field: "reference",
      label: "Référence",
      before: event.referenceBefore,
      after: event.referenceAfter,
    });
  }

  if (
    event.titleBefore !== null &&
    event.titleBefore !== undefined &&
    event.titleAfter !== null &&
    event.titleAfter !== undefined &&
    event.titleBefore !== event.titleAfter
  ) {
    changes.push({
      field: "title",
      label: "Titre",
      before: event.titleBefore,
      after: event.titleAfter,
    });
  }

  // Null is a meaningful category value ("Sans catégorie"). A change exists
  // whenever before and after differ, including null -> a category or vice versa.
  if (
    event.categoryBefore !== undefined &&
    event.categoryAfter !== undefined &&
    event.categoryBefore !== event.categoryAfter
  ) {
    changes.push({
      field: "category",
      label: "Catégorie",
      before: formatCategory(event.categoryBefore),
      after: formatCategory(event.categoryAfter),
    });
  }

  if (
    event.quantityBefore !== null &&
    event.quantityBefore !== undefined &&
    event.quantityAfter !== null &&
    event.quantityAfter !== undefined &&
    event.quantityBefore !== event.quantityAfter
  ) {
    changes.push({
      field: "quantity",
      label: "Quantité",
      before: event.quantityBefore.toLocaleString("fr-FR"),
      after: event.quantityAfter.toLocaleString("fr-FR"),
    });
  }

  return changes;
}

/** Builds the compact Changes-column text from the same entries as the dialog. */
export function getEventChangeSummary(event: StockItemEvent): string {
  const changes = getEventChangeEntries(event);
  return changes.length > 0
    ? changes.map((change) => `${change.label} : ${change.before} → ${change.after}`).join(" · ")
    : "—";
}
