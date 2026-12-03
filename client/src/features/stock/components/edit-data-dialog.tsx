
import { useEffect } from "react";
import {
  Controller,
  useForm,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  UpdateStockItemDataRequestSchema,
  type StockItem,
  type UpdateStockItemDataFormInput,
  type UpdateStockItemDataRequest,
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import { DataModificationReasonOptions } from "../reason-options";

interface EditDataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StockItem | null;
  onSubmit: (values: UpdateStockItemDataRequest) => Promise<void> | void;
  isSubmitting?: boolean;
}

// Use an actual reason code from your existing options.
const DEFAULT_REASON_CODE =
  DataModificationReasonOptions.find(
    (option) => option.value !== "OTHER",
  )?.value ?? "CORRECTION";

const emptyValues: UpdateStockItemDataFormInput = {
  reference: "",
  title: "",
  newQuantity: 0,
  reasonCode: DEFAULT_REASON_CODE,
  reasonText: "",
};

export function EditDataDialog({
  open,
  onOpenChange,
  item,
  onSubmit,
  isSubmitting = false,
}: EditDataDialogProps) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: {
      errors,
      isSubmitting: isFormSubmitting,
    },
  } = useForm<
    UpdateStockItemDataFormInput,
    unknown,
    UpdateStockItemDataRequest
  >({
    resolver: zodResolver(UpdateStockItemDataRequestSchema),
    defaultValues: emptyValues,
    mode: "onSubmit",
  });

  const reasonCode = useWatch({
    control,
    name: "reasonCode",
  });

  const isBusy = isSubmitting || isFormSubmitting;

  useEffect(() => {
    if (!open || !item) return;

    reset({
      reference: item.reference,
      title: item.title,
      newQuantity: item.quantity,
      reasonCode: DEFAULT_REASON_CODE,
      reasonText: "",
    });
  }, [open, item, reset]);

  if (!item) return null;

  const currentItem = item;

  // Called when Zod/RHF validation fails.
  function handleInvalid(
    validationErrors: FieldErrors<UpdateStockItemDataFormInput>,
  ) {
    console.error(
      "[PressStock] Edit form validation failed:",
      validationErrors,
    );

    console.error(
      "[PressStock] Current form values:",
      getValues(),
    );
  }

  async function submit(values: UpdateStockItemDataRequest) {
    console.log("[PressStock] Edit form submitted:", values);

    await onSubmit({
      ...values,
      reference: values.reference.trim(),
      title: values.title.trim(),
      reasonText:
        values.reasonCode === "OTHER"
          ? values.reasonText?.trim()
          : undefined,
    });
  }

  function handleReasonChange(
    value: string | null,
    onChange: (value: string) => void,
  ) {
    const nextValue = value ?? DEFAULT_REASON_CODE;

    onChange(nextValue);

    if (nextValue !== "OTHER") {
      setValue("reasonText", "", {
        shouldDirty: true,
        shouldValidate: false,
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            Modifier les données de l'article
          </DialogTitle>

          <DialogDescription>
            Mettez à jour la référence, le titre ou la quantité.
            Le motif sera ajouté à l'historique.
          </DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={handleSubmit(submit, handleInvalid)}
          className="space-y-5"
        >
          {/* Current article */}
          <div className="rounded-lg border bg-muted/40 p-3 text-sm">
            <p className="text-muted-foreground">
              Article en cours de modification
            </p>

            <p className="mt-1 font-medium">
              {currentItem.title}
            </p>

            <p className="font-mono text-xs text-muted-foreground">
              {currentItem.reference}
            </p>

            <p className="mt-2">
              Quantité actuelle :{" "}
              <strong className="tabular-nums">
                {currentItem.quantity}
              </strong>
            </p>
          </div>

          {/* Reference */}
          <div className="space-y-2">
            <label
              htmlFor="stock-edit-reference"
              className="text-sm font-medium"
            >
              Référence <span className="text-destructive">*</span>
            </label>

            <Input
              id="stock-edit-reference"
              autoComplete="off"
              maxLength={64}
              disabled={isBusy}
              aria-invalid={Boolean(errors.reference)}
              aria-describedby={
                errors.reference
                  ? "stock-edit-reference-error"
                  : undefined
              }
              {...register("reference")}
            />

            {errors.reference && (
              <p
                id="stock-edit-reference-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {errors.reference.message}
              </p>
            )}

            <p className="text-xs text-muted-foreground">
              64 caractères maximum. Toute référence doit rester unique.
            </p>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <label
              htmlFor="stock-edit-title"
              className="text-sm font-medium"
            >
              Titre <span className="text-destructive">*</span>
            </label>

            <Input
              id="stock-edit-title"
              autoComplete="off"
              maxLength={200}
              disabled={isBusy}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title ? "stock-edit-title-error" : undefined
              }
              {...register("title")}
            />

            {errors.title && (
              <p
                id="stock-edit-title-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <label
              htmlFor="stock-edit-quantity"
              className="text-sm font-medium"
            >
              Nouvelle quantité{" "}
              <span className="text-destructive">*</span>
            </label>

            <Input
              id="stock-edit-quantity"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              disabled={isBusy}
              aria-invalid={Boolean(errors.newQuantity)}
              aria-describedby={
                errors.newQuantity
                  ? "stock-edit-quantity-error"
                  : undefined
              }
              {...register("newQuantity", {
                valueAsNumber: true,
              })}
            />

            {errors.newQuantity && (
              <p
                id="stock-edit-quantity-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {errors.newQuantity.message}
              </p>
            )}

            <p className="text-xs text-muted-foreground">
              La quantité ne peut pas être négative.
            </p>
          </div>

          {/* Modification reason */}
          <div className="space-y-2">
            <label
              htmlFor="stock-edit-reason"
              className="text-sm font-medium"
            >
              Motif de la modification{" "}
              <span className="text-destructive">*</span>
            </label>

            <p className="text-xs text-muted-foreground">
              Ce motif permettra de comprendre la modification
              dans l'historique des événements.
            </p>

            <Controller
              control={control}
              name="reasonCode"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) =>
                    handleReasonChange(value, field.onChange)
                  }
                  disabled={isBusy}
                >
                  <SelectTrigger
                    id="stock-edit-reason"
                    aria-invalid={Boolean(errors.reasonCode)}
                  >
                    <SelectValue placeholder="Choisir un motif">
                      {DataModificationReasonOptions.find(
                        (option) => option.value === field.value,
                      )?.label ?? "Choisir un motif"}
                    </SelectValue>
                  </SelectTrigger>

                  <SelectContent>
                    {DataModificationReasonOptions.map((option) => (
                      <SelectItem
                        key={option.value}
                        value={option.value}
                      >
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

          {/* Custom reason */}
          {reasonCode === "OTHER" && (
            <div className="space-y-2">
              <label
                htmlFor="stock-edit-reason-text"
                className="text-sm font-medium"
              >
                Précisez le motif{" "}
                <span className="text-destructive">*</span>
              </label>

              <Textarea
                id="stock-edit-reason-text"
                rows={3}
                maxLength={500}
                disabled={isBusy}
                placeholder="Expliquez la raison de cette modification…"
                aria-invalid={Boolean(errors.reasonText)}
                aria-describedby={
                  errors.reasonText
                    ? "stock-edit-reason-text-error"
                    : undefined
                }
                {...register("reasonText")}
              />

              <p className="text-xs text-muted-foreground">
                500 caractères maximum.
              </p>

              {errors.reasonText && (
                <p
                  id="stock-edit-reason-text-error"
                  className="text-sm text-destructive"
                  role="alert"
                >
                  {errors.reasonText.message}
                </p>
              )}
            </div>
          )}

          {/* General validation feedback */}
          {Object.keys(errors).length > 0 && (
            <div
              className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              role="alert"
            >
              Certains champs contiennent des erreurs.
              Vérifiez les informations indiquées avant de continuer.
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isBusy}
            >
              Annuler
            </Button>

            <Button
              type="submit"
              disabled={isBusy}
            >
              {isBusy
                ? "Enregistrement…"
                : "Enregistrer les modifications"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
