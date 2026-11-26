import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { updateStockQuantitySchema, type UpdateStockQuantityFormValues } from "../schemas";
import type { StockEmployee, StockItem } from "../types";

type EditQuantityDialogProps = {
  item: StockItem | null;
  employees: StockEmployee[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: UpdateStockQuantityFormValues) => void;
};

export function EditQuantityDialog({ item, employees, open, onOpenChange, onSubmit }: EditQuantityDialogProps) {
  const form = useForm<UpdateStockQuantityFormValues>({
    resolver: zodResolver(updateStockQuantitySchema),
    defaultValues: { quantity: 0, employeeId: "", reason: "Ajustement de stock" },
  });

  useEffect(() => {
    if (item && open) {
      form.reset({
        quantity: item.quantity,
        employeeId: "",
        reason: "Ajustement de stock",
      });
    }
  }, [item, open, form]);

  function handleSubmit(values: UpdateStockQuantityFormValues) {
    onSubmit(values);
    form.reset();
  }

  const errors = form.formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Modifier la quantité</DialogTitle>
          <DialogDescription>
            {item ? `${item.title} · ${item.reference}` : "Modifiez le stock de l'article."}
          </DialogDescription>
        </DialogHeader>

        <form id="edit-stock-quantity-form" onSubmit={form.handleSubmit(handleSubmit)} noValidate className="space-y-4">
          <div className="rounded-lg bg-muted/60 p-3 text-sm">
            Quantité actuelle : <strong>{item?.quantity ?? 0}</strong> unité(s)
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-stock-quantity">Nouvelle quantité</Label>
            <Input
              id="edit-stock-quantity"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              {...form.register("quantity", { valueAsNumber: true })}
              aria-invalid={!!errors.quantity}
            />
            {errors.quantity && <p className="text-sm text-destructive">{errors.quantity.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-stock-employee">Modifié par</Label>
            <select id="edit-stock-employee" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" {...form.register("employeeId")}>
              <option value="">Sélectionner un employé</option>
              {employees.map((employee) => <option key={employee.id} value={employee.id}>{[employee.firstName, employee.lastName].filter(Boolean).join(" ")}</option>)}
            </select>
            {errors.employeeId && <p className="text-sm text-destructive">{errors.employeeId.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-stock-reason">Motif</Label>
            <Input id="edit-stock-reason" {...form.register("reason")} />
            {errors.reason && <p className="text-sm text-destructive">{errors.reason.message}</p>}
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button type="submit" form="edit-stock-quantity-form">Enregistrer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
