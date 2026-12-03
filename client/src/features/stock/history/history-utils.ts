import type { StockItemEvent } from "@anasnejmi/press-stock-contracts";

import {
  getArchiveReasonLabel,
  getQuantityReasonLabel,
} from "../reason-options";

export const eventLabels: Record<StockItemEvent["type"], string> = {
  CREATED: "Article ajouté",
  DATA_MODIFIED: "Données modifiées",
  ARCHIVED: "Article archivé",
  RESTORED: "Article restauré",
};

export const eventBadgeClasses: Record<StockItemEvent["type"], string> = {
  CREATED: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  DATA_MODIFIED: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  ARCHIVED: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  RESTORED: "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
};

export function getActorName(event: StockItemEvent): string {
  const name = [event.actor.firstName, event.actor.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || "Utilisateur inconnu";
}

export function formatEventDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date inconnue";

  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function getEventReasonLabel(event: StockItemEvent): string {
  if (!event.reasonCode) return "Aucun motif renseigné";

  const label = event.type === "ARCHIVED"
    ? getArchiveReasonLabel(event.reasonCode)
    : getQuantityReasonLabel(event.reasonCode);

  return event.reasonText ? `${label} — ${event.reasonText}` : label;
}

export function getQuantityTransition(event: StockItemEvent): string {
  if (event.quantityBefore === null || event.quantityAfter === null) return "—";
  return `${event.quantityBefore} → ${event.quantityAfter}`;
}

export function getQuantityDeltaLabel(event: StockItemEvent): string {
  if (event.quantityDelta === null) return "—";
  if (event.quantityDelta > 0) return `+${event.quantityDelta}`;
  return String(event.quantityDelta);
}

export function getEventSearchText(event: StockItemEvent): string {
  return [
    eventLabels[event.type],
    event.type,
    event.item.title,
    event.item.reference,
    getActorName(event),
    getEventReasonLabel(event),
    event.reasonCode ?? "",
    event.itemId,
    event.id,
    getQuantityTransition(event),
    getQuantityDeltaLabel(event),
    formatEventDate(event.createdAt),
  ]
    .join(" ")
    .toLocaleLowerCase("fr-FR");
}

export function getEventSummary(event: StockItemEvent): string {
  return [
    `Opération : ${eventLabels[event.type]}`,
    `Article : ${event.item.title}`,
    `Référence : ${event.item.reference}`,
    `Date : ${formatEventDate(event.createdAt)}`,
    `Effectuée par : ${getActorName(event)}`,
    `Quantité : ${getQuantityTransition(event)}`,
    `Variation : ${getQuantityDeltaLabel(event)}`,
    `Motif : ${getEventReasonLabel(event)}`,
    `Identifiant : ${event.id}`,
  ].join("\n");
}
