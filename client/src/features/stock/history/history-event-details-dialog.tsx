import type { StockItemEvent } from "@anasnejmi/press-stock-contracts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  eventBadgeClasses,
  eventLabels,
  formatEventDate,
  getActorName,
  getEventReasonLabel,
} from "./history-utils";
import { getEventChangeEntries } from "./history-event-changes";

interface HistoryEventDetailsDialogProps {
  event: StockItemEvent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HistoryEventDetailsDialog({
  event,
  open,
  onOpenChange,
}: HistoryEventDetailsDialogProps) {
  if (!event) return null;

  const changes = getEventChangeEntries(event);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <div className="mb-1">
            <Badge variant="outline" className={eventBadgeClasses[event.type]}>
              {eventLabels[event.type]}
            </Badge>
          </div>
          <DialogTitle>Détails de l’opération</DialogTitle>
          <DialogDescription>
            {formatEventDate(event.createdAt)} · {getActorName(event)}
          </DialogDescription>
        </DialogHeader>

        <section className="rounded-lg border bg-muted/30 p-3">
          <p className="text-xs font-medium text-muted-foreground">
            Article au moment de l’opération
          </p>
          <p className="mt-1 font-semibold">{event.item.title}</p>
          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
            {event.item.reference}
          </p>
          {event.item.category ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Catégorie : {event.item.category}
            </p>
          ) : null}
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Modifications enregistrées</h3>

          {event.type === "DATA_MODIFIED" && changes.length > 0 ? (
            <div className="divide-y rounded-lg border">
              {changes.map((change) => (
                <div
                  key={change.field}
                  className="grid gap-1 p-3 sm:grid-cols-[110px_minmax(0,1fr)] sm:items-center"
                >
                  <span className="text-xs font-medium text-muted-foreground">
                    {change.label}
                  </span>
                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                    <span className="min-w-0 break-words rounded bg-muted px-2 py-1">
                      {change.before}
                    </span>
                    <span aria-hidden="true" className="text-muted-foreground">
                      →
                    </span>
                    <span className="min-w-0 break-words rounded bg-primary/10 px-2 py-1 font-medium">
                      {change.after}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : event.type === "CREATED" ? (
            <p className="rounded-lg border p-3 text-sm">
              Article créé avec une quantité initiale de{" "}
              <strong>{event.quantityAfter ?? 0}</strong> unité(s).
            </p>
          ) : event.type === "ARCHIVED" ? (
            <p className="rounded-lg border p-3 text-sm">
              L’article a été retiré du stock actif. Sa quantité conservée dans les
              archives est de <strong>{event.quantityBefore ?? 0}</strong> unité(s).
            </p>
          ) : event.type === "RESTORED" ? (
            <p className="rounded-lg border p-3 text-sm">
              L’article a été restauré dans le stock actif avec{" "}
              <strong>{event.quantityAfter ?? 0}</strong> unité(s).
            </p>
          ) : (
            <p className="rounded-lg border p-3 text-sm text-muted-foreground">
              {event.type === "DATA_MODIFIED"
                ? "Aucune différence de champ exploitable n’est enregistrée pour cet événement."
                : "Cet événement historique ne contient pas de détail de champ."}
            </p>
          )}
        </section>

        {event.reasonCode ? (
          <section className="space-y-1">
            <h3 className="text-sm font-semibold">Motif</h3>
            <p className="text-sm">{getEventReasonLabel(event)}</p>
            {event.reasonText ? (
              <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm">
                {event.reasonText}
              </p>
            ) : null}
          </section>
        ) : null}

        <dl className="grid gap-2 rounded-lg border p-3 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Identifiant événement</dt>
            <dd className="mt-0.5 break-all font-mono">{event.id}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Identifiant article</dt>
            <dd className="mt-0.5 break-all font-mono">{event.itemId}</dd>
          </div>
        </dl>

        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Fermer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
