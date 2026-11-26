import { format } from "date-fns";
import { fr } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

import { PressCover } from "./press-cover";
import type { StockItem } from "../types";

type StockItemDetailsDialogProps = {
  item: StockItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const formatDate = (value: string) =>
  format(new Date(value), "dd MMMM yyyy à HH:mm", { locale: fr });

export function StockItemDetailsDialog({ item, open, onOpenChange }: StockItemDetailsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {item && (
          <>
            <DialogHeader>
              <DialogTitle>Fiche article</DialogTitle>
              <DialogDescription>Informations de la référence en réserve.</DialogDescription>
            </DialogHeader>

            <div className="flex gap-4">
              <PressCover item={item} className="w-20 rounded-lg" />
              <div className="min-w-0 space-y-2">
                <h3 className="font-semibold leading-snug">{item.title}</h3>
                <p className="break-all text-sm text-muted-foreground">{item.reference}</p>
                <Badge variant="secondary">{item.category}</Badge>
                <p className="text-xl font-semibold tabular-nums">{item.quantity} unité(s)</p>
              </div>
            </div>

            <dl className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Ajouté par</dt>
                <dd className="mt-1 font-medium">{[item.createdBy.firstName, item.createdBy.lastName].filter(Boolean).join(" ")}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Date d'ajout</dt>
                <dd className="mt-1 font-medium">{formatDate(item.createdAt)}</dd>
              </div>
              {item.updatedAt && (
                <div>
                  <dt className="text-muted-foreground">Dernière modification</dt>
                  <dd className="mt-1 font-medium">{formatDate(item.updatedAt)}</dd>
                </div>
              )}
              {item.updatedBy && (
                <div>
                  <dt className="text-muted-foreground">Modifié par</dt>
                  <dd className="mt-1 font-medium">{[item.updatedBy.firstName, item.updatedBy.lastName].filter(Boolean).join(" ")}</dd>
                </div>
              )}
            </dl>

            <DialogFooter>
              <Button type="button" onClick={() => onOpenChange(false)}>Fermer</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
