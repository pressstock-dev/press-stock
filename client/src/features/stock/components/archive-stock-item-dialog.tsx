import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArchiveStockItemRequestSchema,
  type ArchiveStockItemFormInput,
  type ArchiveStockItemRequest,
  type StockItem,
} from "@anasnejmi/press-stock-contracts";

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import { archiveReasonOptions } from "../reason-options";

interface ArchiveStockItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StockItem | null;
  onSubmit: (values: ArchiveStockItemRequest) => Promise<void> | void;
  isSubmitting?: boolean;
  /** @deprecated Archiving now saves and clears the quantity automatically. */
  onRequestQuantityChange?: () => void;
}

// Start without a selected reason so the user must consciously choose one.
const emptyValues: ArchiveStockItemFormInput = {
  reasonCode: "" as ArchiveStockItemFormInput["reasonCode"],
  reasonText: "",
};

export function ArchiveStockItemDialog({
  open,
  onOpenChange,
  item,
  onSubmit,
  isSubmitting = false,
}: ArchiveStockItemDialogProps) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<ArchiveStockItemFormInput, unknown, ArchiveStockItemRequest>({
    resolver: zodResolver(ArchiveStockItemRequestSchema),
    defaultValues: emptyValues,
  });

  const reasonCode = useWatch({ control, name: "reasonCode" });
  const isBusy = isSubmitting || isFormSubmitting;
  const selectedReasonLabel = archiveReasonOptions.find(
    (option) => option.value === reasonCode,
  )?.label;

  useEffect(() => {
    if (open && item) reset(emptyValues);
  }, [open, item?.id, reset]);

  if (!item) return null;

  async function submit(values: ArchiveStockItemRequest) {
    await onSubmit({
      ...values,
      reasonText:
        values.reasonCode === "OTHER" ? values.reasonText?.trim() : undefined,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Archiver cet article ?</DialogTitle>
          <DialogDescription>
            Après validation, l’article sera retiré du stock actif et placé dans
            les archives. Son historique sera conservé.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} className="space-y-5">
          <div className="rounded-lg border bg-muted/40 p-3 text-sm">
            <p className="font-medium">{item.title}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {item.reference}
            </p>
            <p className="mt-2">
              Quantité actuelle :{" "}
              <strong className="tabular-nums">{item.quantity}</strong>
            </p>
          </div>

          <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3">
            <p className="text-sm font-semibold">Que devient la quantité ?</p>
            <p className="text-sm text-muted-foreground">
              Vous n’avez pas besoin de mettre le stock à zéro au préalable.
              Lors de l’archivage, la quantité actuelle ({item.quantity}) sera
              automatiquement retirée du stock actif et sauvegardée dans les
              archives. Elle sera récupérée uniquement si vous restaurez un
              article archivé par erreur.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="stock-archive-reason"
              className="text-sm font-medium"
            >
              Motif de l’archivage <span className="text-destructive">*</span>
            </label>
            <p className="text-xs text-muted-foreground">
              La restauration ne sera possible que si vous choisissez « Archivé
              par erreur ».
            </p>

            <Controller
              control={control}
              name="reasonCode"
              render={({ field }) => (
                <Select
                  value={field.value || null}
                  onValueChange={(value) => {
                    const nextValue = value ?? "";
                    field.onChange(nextValue);
                    if (nextValue !== "OTHER") {
                      setValue("reasonText", "", { shouldValidate: true });
                    }
                  }}
                  disabled={isBusy}
                >
                  <SelectTrigger
                    id="stock-archive-reason"
                    aria-invalid={Boolean(errors.reasonCode)}
                  >
                    <SelectValue placeholder="Choisir un motif d’archivage">
                      {selectedReasonLabel ?? "Choisir un motif d’archivage"}
                    </SelectValue>
                  </SelectTrigger>

                  <SelectContent>
                    {archiveReasonOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />

            {errors.reasonCode && (
              <p className="text-sm text-destructive" role="alert">
                {errors.reasonCode.message}
              </p>
            )}
          </div>

          {reasonCode === "OTHER" && (
            <div className="space-y-2">
              <label
                htmlFor="stock-archive-reason-text"
                className="text-sm font-medium"
              >
                Précisez le motif <span className="text-destructive">*</span>
              </label>
              <Textarea
                id="stock-archive-reason-text"
                rows={3}
                maxLength={500}
                placeholder="Expliquez pourquoi cet article doit être archivé…"
                aria-invalid={Boolean(errors.reasonText)}
                aria-describedby={
                  errors.reasonText
                    ? "stock-archive-reason-text-error"
                    : undefined
                }
                {...register("reasonText")}
              />
              <p className="text-xs text-muted-foreground">
                500 caractères maximum.
              </p>
              {errors.reasonText && (
                <p
                  id="stock-archive-reason-text-error"
                  className="text-sm text-destructive"
                  role="alert"
                >
                  {errors.reasonText.message}
                </p>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isBusy}
            >
              Annuler
            </Button>
            <Button type="submit" variant="destructive" disabled={isBusy}>
              {isBusy ? "Archivage…" : "Confirmer l’archivage"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
