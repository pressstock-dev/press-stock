import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { archiveStockItemSchema, type ArchiveStockItemFormValues } from "../schemas";
import type { StockEmployee, StockItem } from "../types";

type ArchiveStockItemDialogProps = {
  item: StockItem | null;
  employees: StockEmployee[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ArchiveStockItemFormValues) => void;
};

export function ArchiveStockItemDialog({ item, employees, open, onOpenChange, onSubmit }: ArchiveStockItemDialogProps) {
  const form = useForm<ArchiveStockItemFormValues>({
    resolver: zodResolver(archiveStockItemSchema),
    defaultValues: { employeeId: "", reason: "Article retiré de la réserve" },
  });

  useEffect(() => {
    if (open) form.reset({ employeeId: "", reason: "Article retiré de la réserve" });
  }, [open, form]);

  function handleSubmit(values: ArchiveStockItemFormValues) {
    onSubmit(values);
    form.reset();
  }

  const errors = form.formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Archiver cet article ?</DialogTitle>
          <DialogDescription>
            {item ? `${item.title} · ${item.reference}` : "L'article sera retiré de la liste active."}
            {item && item.quantity > 0 && (
              <span className="mt-2 block font-medium text-destructive">
                Attention : {item.quantity} exemplaire(s) sont encore indiqués en stock.
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <form id="archive-stock-item-form" onSubmit={form.handleSubmit(handleSubmit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="archive-stock-employee">Archivé par</Label>
            <select id="archive-stock-employee" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" {...form.register("employeeId")}>
              <option value="">Sélectionner un employé</option>
              {employees.map((employee) => <option key={employee.id} value={employee.id}>{[employee.firstName, employee.lastName].filter(Boolean).join(" ")}</option>)}
            </select>
            {errors.employeeId && <p className="text-sm text-destructive">{errors.employeeId.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="archive-stock-reason">Motif d'archivage</Label>
            <Input id="archive-stock-reason" {...form.register("reason")} />
            {errors.reason && <p className="text-sm text-destructive">{errors.reason.message}</p>}
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button type="submit" form="archive-stock-item-form" variant="destructive">Archiver l'article</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
