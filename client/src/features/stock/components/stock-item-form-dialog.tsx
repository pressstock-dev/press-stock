
import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CreateStockItemRequestSchema,
  type CreateStockItemFormInput,
  type CreateStockItemRequest,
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

import {
  NO_CATEGORY_VALUE,
  OTHER_CATEGORY_VALUE,
  stockCategoryOptions,
} from "../category-options";

interface StockItemFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: CreateStockItemRequest) => Promise<void> | void;
  isSubmitting?: boolean;
}

const defaultValues: CreateStockItemFormInput = {
  reference: "",
  title: "",
  category: "",
  initialQuantity: 1,
};

export function StockItemFormDialog({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
}: StockItemFormDialogProps) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<CreateStockItemFormInput, unknown, CreateStockItemRequest>({
    resolver: zodResolver(CreateStockItemRequestSchema),
    defaultValues,
  });

  const category = useWatch({ control, name: "category" }) ?? "";
  const isBusy = isSubmitting || isFormSubmitting;

  const isKnownCategory = stockCategoryOptions.some(
    (option) => option.value === category,
  );

  const isCustomCategory =
    category === OTHER_CATEGORY_VALUE ||
    (category.length > 0 && !isKnownCategory);

  const selectedCategory = isCustomCategory
    ? OTHER_CATEGORY_VALUE
    : category || NO_CATEGORY_VALUE;

  // Base UI SelectValue renders its children as the selected display text.
  // Never expose internal sentinels or category codes in the closed trigger.
  const selectedCategoryLabel =
    selectedCategory === NO_CATEGORY_VALUE
      ? "Sans catégorie"
      : selectedCategory === OTHER_CATEGORY_VALUE
        ? "Autre — saisir une catégorie"
        : stockCategoryOptions.find(
            (option) => option.value === selectedCategory,
          )?.label ?? "Choisir une catégorie";

  // Reset form values when the dialog opens.
  useEffect(() => {
    if (open) {
      reset(defaultValues);
    }
  }, [open, reset]);

  function handleCategoryChange(value: string | null) {
    const nextValue = value ?? NO_CATEGORY_VALUE;

    clearErrors("category");

    if (nextValue === OTHER_CATEGORY_VALUE) {
      // Internal marker keeps the custom input visible.
      setValue("category", OTHER_CATEGORY_VALUE, {
        shouldDirty: true,
        shouldValidate: false,
      });
      return;
    }

    setValue(
      "category",
      nextValue === NO_CATEGORY_VALUE ? "" : nextValue,
      {
        shouldDirty: true,
        shouldValidate: true,
      },
    );
  }

  async function submit(values: CreateStockItemRequest) {
    const rawCategory = values.category?.trim() ?? "";

    const isCustomEntry =
      rawCategory === OTHER_CATEGORY_VALUE ||
      (rawCategory.length > 0 &&
        !stockCategoryOptions.some(
          (option) => option.value === rawCategory,
        ));

    if (isCustomEntry && !rawCategory) {
      setError("category", {
        type: "manual",
        message: "Saisissez une catégorie personnalisée.",
      });
      return;
    }

    if (rawCategory === OTHER_CATEGORY_VALUE) {
      setError("category", {
        type: "manual",
        message: "Saisissez une catégorie personnalisée.",
      });
      return;
    }

    await onSubmit({
      ...values,
      reference: values.reference.trim(),
      title: values.title.trim(),
      category: rawCategory,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Ajouter un article</DialogTitle>
          <DialogDescription>
            Créez une référence et indiquez la quantité actuellement
            disponible dans la réserve.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} className="space-y-5">
          {/* Reference */}
          <div className="space-y-2">
            <label htmlFor="stock-reference" className="text-sm font-medium">
              Référence <span className="text-destructive">*</span>
            </label>

            <Input
              id="stock-reference"
              autoFocus
              autoComplete="off"
              maxLength={64}
              placeholder="Ex. PRESSE-001"
              aria-invalid={Boolean(errors.reference)}
              aria-describedby={
                errors.reference ? "stock-reference-error" : undefined
              }
              {...register("reference")}
            />

            {errors.reference && (
              <p
                id="stock-reference-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {errors.reference.message}
              </p>
            )}

            <p className="text-xs text-muted-foreground">
              64 caractères maximum. La référence doit être unique.
            </p>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <label htmlFor="stock-title" className="text-sm font-medium">
              Titre <span className="text-destructive">*</span>
            </label>

            <Input
              id="stock-title"
              autoComplete="off"
              maxLength={200}
              placeholder="Nom de l'article ou de la publication"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title ? "stock-title-error" : undefined
              }
              {...register("title")}
            />

            {errors.title && (
              <p
                id="stock-title-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Category */}
          <div className="space-y-2">
            <label
              htmlFor="stock-category-select"
              className="text-sm font-medium"
            >
              Catégorie{" "}
              <span className="text-muted-foreground">(facultatif)</span>
            </label>

            <p className="text-xs text-muted-foreground">
              Choisissez une catégorie connue ou sélectionnez « Autre »
              pour saisir une valeur.
            </p>

            <Select
              value={selectedCategory}
              onValueChange={handleCategoryChange}

            >
              <SelectTrigger
                id="stock-category-select"
                aria-invalid={Boolean(errors.category)}
                className='w-64'
              >
                <SelectValue placeholder="Choisir une catégorie">
                  {selectedCategoryLabel}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                <SelectItem value={NO_CATEGORY_VALUE}>
                  Sans catégorie
                </SelectItem>

                {stockCategoryOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}

                <SelectItem value={OTHER_CATEGORY_VALUE}>
                  Autre — saisir une catégorie
                </SelectItem>
              </SelectContent>
            </Select>

            {isCustomCategory && (
              <div className="space-y-2 pt-1">
                <label
                  htmlFor="stock-custom-category"
                  className="text-sm font-medium"
                >
                  Catégorie personnalisée{" "}
                  <span className="text-destructive">*</span>
                </label>

                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Input
                      {...field}
                      id="stock-custom-category"
                      value={
                        field.value === OTHER_CATEGORY_VALUE
                          ? ""
                          : field.value ?? ""
                      }
                      autoComplete="off"
                      maxLength={80}
                      placeholder="Saisissez la catégorie"
                      aria-invalid={Boolean(errors.category)}
                      aria-describedby={
                        errors.category
                          ? "stock-category-error"
                          : undefined
                      }
                      onChange={(event) => {
                        const value = event.currentTarget.value;

                        // Keep the custom field visible when emptied.
                        field.onChange(
                          value === ""
                            ? OTHER_CATEGORY_VALUE
                            : value,
                        );

                        if (value.trim()) {
                          clearErrors("category");
                        }
                      }}
                    />
                  )}
                />
              </div>
            )}

            {errors.category && (
              <p
                id="stock-category-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {errors.category.message}
              </p>
            )}
          </div>

          {/* Initial quantity */}
          <div className="space-y-2">
            <label
              htmlFor="stock-initial-quantity"
              className="text-sm font-medium"
            >
              Quantité initiale{" "}
              <span className="text-destructive">*</span>
            </label>

            <Input
              id="stock-initial-quantity"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              aria-invalid={Boolean(errors.initialQuantity)}
              aria-describedby={
                errors.initialQuantity
                  ? "stock-quantity-error"
                  : undefined
              }
              {...register("initialQuantity", {
                valueAsNumber: true,
              })}
            />

            {errors.initialQuantity && (
              <p
                id="stock-quantity-error"
                className="text-sm text-destructive"
                role="alert"
              >
                {errors.initialQuantity.message}
              </p>
            )}

            <p className="text-xs text-muted-foreground">
              Indiquez le nombre d'exemplaires présents au moment de la
              création.
            </p>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isBusy}
            >
              Annuler
            </Button>

            <Button type="submit" disabled={isBusy}>
              {isBusy ? "Ajout…" : "Ajouter l'article"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
