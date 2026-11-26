import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { stockItemFormSchema, type StockItemFormValues } from "../schemas";
import type { StockEmployee } from "../types";

type StockItemFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: StockEmployee[];
  onSubmit: (values: StockItemFormValues) => void;
};

const defaultValues: StockItemFormValues = {
  reference: "",
  title: "",
  category: "Jeux de lettres",
  quantity: 1,
  employeeId: "",
};

export function StockItemFormDialog({
  open,
  onOpenChange,
  employees,
  onSubmit,
}: StockItemFormDialogProps) {
  const form = useForm<StockItemFormValues>({
    resolver: zodResolver(stockItemFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) form.reset(defaultValues);
  }, [open, form]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) form.reset(defaultValues);
    onOpenChange(nextOpen);
  }

  function handleSubmit(values: StockItemFormValues) {
    onSubmit(values);
    form.reset(defaultValues);
  }

  const errors = form.formState.errors;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ajouter un article</DialogTitle>
          <DialogDescription>
            Renseignez la référence, les informations de l'article et la quantité mise en réserve.
          </DialogDescription>
        </DialogHeader>

        <form id="stock-item-form" onSubmit={form.handleSubmit(handleSubmit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="stock-reference">Référence / code-barres</Label>
            <Input
              id="stock-reference"
              placeholder="Saisir ou scanner la référence"
              autoComplete="off"
              {...form.register("reference")}
              aria-invalid={!!errors.reference}
            />
            {errors.reference && <p className="text-sm text-destructive">{errors.reference.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="stock-title">Titre de l'article</Label>
            <Input
              id="stock-title"
              placeholder="Ex. Mots fléchés — Grand format"
              {...form.register("title")}
              aria-invalid={!!errors.title}
            />
            {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="stock-category">Catégorie</Label>
              <select
                id="stock-category"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...form.register("category")}
              >
                {[
                  "Jeux de lettres",
                  "Jeux de logique",
                  "People",
                  "Moto",
                  "Sciences",
                  "Histoire",
                  "Bricolage",
                  "Enfants",
                  "Bien-être",
                  "Autre",
                ].map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock-quantity">Quantité</Label>
              <Input
                id="stock-quantity"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                {...form.register("quantity", { valueAsNumber: true })}
                aria-invalid={!!errors.quantity}
              />
              {errors.quantity && <p className="text-sm text-destructive">{errors.quantity.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="stock-created-by">Ajouté par</Label>
            <select
              id="stock-created-by"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...form.register("employeeId")}
            >
              <option value="">Sélectionner un employé</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {[employee.firstName, employee.lastName].filter(Boolean).join(" ")}
                </option>
              ))}
            </select>
            {errors.employeeId && <p className="text-sm text-destructive">{errors.employeeId.message}</p>}
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            Annuler
          </Button>
          <Button type="submit" form="stock-item-form" disabled={form.formState.isSubmitting}>
            Ajouter au stock
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
