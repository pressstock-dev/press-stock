import { format } from "date-fns";
import { fr } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

import { PressCover } from "./press-cover";
import type { StockItem } from "../types";

type StockItemDetailsDialogProps = {
  item: StockItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "Non renseignée";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date invalide";

  return format(date, "dd MMMM yyyy à HH:mm", { locale: fr });
}

function getPersonName(person: { firstName: string; lastName: string | null } | null | undefined) {
  if (!person) return "Non renseigné";
  return [person.firstName, person.lastName].filter(Boolean).join(" ") || "Non renseigné";
}

export function StockItemDetailsDialog({
  item,
  open,
  onOpenChange,
}: StockItemDetailsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {item && (
          <>
            <DialogHeader>
              <DialogTitle>Fiche article</DialogTitle>
              <DialogDescription>
                Informations de la référence enregistrée dans la réserve.
              </DialogDescription>
            </DialogHeader>

            <div className="flex min-w-0 items-start gap-4">
              <PressCover item={item} className="w-20 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <h3 className="break-words font-semibold leading-snug">{item.title}</h3>
                <p className="break-all font-mono text-sm text-muted-foreground">
                  {item.reference}
                </p>
                <Badge variant="secondary">{item.category?.trim() || "Sans catégorie"}</Badge>
                <p className="text-2xl font-semibold tabular-nums">
                  {item.quantity.toLocaleString("fr-FR")}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    {item.quantity > 1 ? "unités" : "unité"}
                  </span>
                </p>
              </div>
            </div>

            <dl className="grid gap-4 rounded-lg border p-4 text-sm sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-muted-foreground">Ajouté par</dt>
                <dd className="mt-1 break-words font-medium">{getPersonName(item.createdBy)}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted-foreground">Date d'ajout</dt>
                <dd className="mt-1 font-medium">{formatDate(item.createdAt)}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted-foreground">Dernière modification</dt>
                <dd className="mt-1 font-medium">{formatDate(item.updatedAt)}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted-foreground">Modifié par</dt>
                <dd className="mt-1 break-words font-medium">{getPersonName(item.updatedBy)}</dd>
              </div>
            </dl>

            <DialogFooter>
              <Button type="button" onClick={() => onOpenChange(false)}>
                Fermer
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
