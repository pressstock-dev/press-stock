import { useMemo, useState } from "react";
import type { SortingState } from "@tanstack/react-table";
import { differenceInCalendarDays } from "date-fns";
import {
  Archive,
  ArchiveIcon,
  ArrowDownUp,
  FileDown,
  FileSpreadsheet,
  Package,
  Plus,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";

import type {
  ArchiveStockItemRequest,
  CreateStockItemRequest,
  UpdateStockItemDataRequest,
} from "@anasnejmi/press-stock-contracts";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { ArchiveStockItemDialog } from "../../features/stock/components/archive-stock-item-dialog";
import { EditDataDialog } from "../../features/stock/components/edit-data-dialog";
import { StockItemDetailsDialog } from "../../features/stock/components/stock-item-details-dialog";
import { StockItemFormDialog } from "../../features/stock/components/stock-item-form-dialog";
import { StockItemsTable } from "../../features/stock/components/stock-items-table";
import type { StockItem } from "../../features/stock/types";
import {
  useActiveStockItems,
  useArchiveStockItem,
  useCreateStockItem,
  useUpdateStockItemData,
} from "../../features/stock/hooks/stock.queries";
import {
  downloadCsvFile,
  downloadPdfReport,
  type ExportFilter,
} from "../../features/stock/stock-export";

const quantityFilterOptions = [
  { value: "all", label: "Toutes les quantités" },
  { value: "zero", label: "Stock à zéro" },
  { value: "low", label: "1 à 5 unités" },
  { value: "medium", label: "6 à 10 unités" },
  { value: "high", label: "Plus de 10 unités" },
] as const;

const ageFilterOptions = [
  { value: "all", label: "Toutes les dates" },
  { value: "7", label: "Ces 7 derniers jours" },
  { value: "30", label: "Ces 30 derniers jours" },
  { value: "90", label: "Ces 90 derniers jours" },
  { value: "older", label: "Plus de 90 jours" },
] as const;

const sortOptions = [
  { value: "createdAt:desc", label: "Date d’ajout : plus récent" },
  { value: "createdAt:asc", label: "Date d’ajout : plus ancien" },
  { value: "title:asc", label: "Titre : A à Z" },
  { value: "title:desc", label: "Titre : Z à A" },
  { value: "reference:asc", label: "Référence : A à Z" },
  { value: "quantity:desc", label: "Quantité : décroissante" },
  { value: "quantity:asc", label: "Quantité : croissante" },
] as const;

type QuantityFilterValue = (typeof quantityFilterOptions)[number]["value"];
type AgeFilterValue = (typeof ageFilterOptions)[number]["value"];
type SortValue = (typeof sortOptions)[number]["value"];

type ActorName = {
  firstName: string;
  lastName: string | null;
};

function displayName(actor: ActorName): string {
  return [actor.firstName, actor.lastName].filter(Boolean).join(" ");
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Une erreur inattendue est survenue.";
}

function formatExportDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("fr-FR", { dateStyle: "short" }).format(date);
}

function getSortLabel(value: SortValue): string {
  return sortOptions.find((option) => option.value === value)?.label
    ?? sortOptions[0].label;
}

function toTimestamp(value: string | Date): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

function compareStockItems(left: StockItem, right: StockItem, sortId: string): number {
  switch (sortId) {
    case "title":
      return left.title.localeCompare(right.title, "fr", {
        sensitivity: "base",
      });
    case "reference":
      return left.reference.localeCompare(right.reference, "fr", {
        sensitivity: "base",
        numeric: true,
      });
    case "quantity":
      return left.quantity - right.quantity;
    case "createdAt":
    default:
      return toTimestamp(left.createdAt) - toTimestamp(right.createdAt);
  }
}

function sortStockItems(items: StockItem[], sorting: SortingState): StockItem[] {
  const rule = sorting[0] ?? { id: "createdAt", desc: true };
  const direction = rule.desc ? -1 : 1;

  return items
    .map((item, index) => ({ item, index }))
    .sort((left, right) => {
      const comparison = compareStockItems(left.item, right.item, rule.id);
      return comparison === 0
        ? left.index - right.index
        : comparison * direction;
    })
    .map(({ item }) => item);
}

export default function StockPage() {
  const stockQuery = useActiveStockItems();
  const createMutation = useCreateStockItem();
  const updateDataMutation = useUpdateStockItemData();
  const archiveMutation = useArchiveStockItem();

  // The endpoint returns the complete active list. Filters and sorting are local,
  // so exports can include every matching item rather than only a visible page.
  const items: StockItem[] = stockQuery.data?.items ?? [];

  const [search, setSearch] = useState("");
  const [quantityFilter, setQuantityFilter] =
    useState<QuantityFilterValue>("all");
  const [ageFilter, setAgeFilter] = useState<AgeFilterValue>("all");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);

  const [addOpen, setAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);
  const [archivingItem, setArchivingItem] = useState<StockItem | null>(null);
  const [viewingItem, setViewingItem] = useState<StockItem | null>(null);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr-FR");
    const now = new Date();

    return items.filter((item) => {
      const creatorName = displayName(item.createdBy).toLocaleLowerCase("fr-FR");
      const searchableValues = [
        item.reference,
        item.title,
        item.category ?? "",
        creatorName,
      ];

      const matchesSearch =
        normalizedSearch.length === 0 ||
        searchableValues.some((value) =>
          value.toLocaleLowerCase("fr-FR").includes(normalizedSearch),
        );

      const matchesQuantity =
        quantityFilter === "all" ||
        (quantityFilter === "zero" && item.quantity === 0) ||
        (quantityFilter === "low" && item.quantity >= 1 && item.quantity <= 5) ||
        (quantityFilter === "medium" && item.quantity >= 6 && item.quantity <= 10) ||
        (quantityFilter === "high" && item.quantity > 10);

      const ageInDays = differenceInCalendarDays(now, new Date(item.createdAt));
      const matchesAge =
        ageFilter === "all" ||
        (ageFilter === "7" && ageInDays >= 0 && ageInDays <= 7) ||
        (ageFilter === "30" && ageInDays >= 0 && ageInDays <= 30) ||
        (ageFilter === "90" && ageInDays >= 0 && ageInDays <= 90) ||
        (ageFilter === "older" && ageInDays > 90);

      return matchesSearch && matchesQuantity && matchesAge;
    });
  }, [items, search, quantityFilter, ageFilter]);

  const exportItems = useMemo(
    () => sortStockItems(filteredItems, sorting),
    [filteredItems, sorting],
  );

  const totalUnits = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items],
  );

  const addedLast30Days = useMemo(
    () =>
      items.filter((item) => {
        const age = differenceInCalendarDays(new Date(), new Date(item.createdAt));
        return age >= 0 && age <= 30;
      }).length,
    [items],
  );

  const currentSortValue = (
    sorting[0]
      ? `${sorting[0].id}:${sorting[0].desc ? "desc" : "asc"}`
      : "createdAt:desc"
  ) as SortValue;

  const hasActiveFilters =
    search.trim().length > 0 || quantityFilter !== "all" || ageFilter !== "all";
  const hasNonDefaultSorting = currentSortValue !== "createdAt:desc";
  const sortLabel = getSortLabel(currentSortValue);
  const canExport = !stockQuery.isLoading && !stockQuery.isError && exportItems.length > 0;

  const exportFilters = useMemo<ExportFilter[]>(() => {
    const filters: ExportFilter[] = [];
    const trimmedSearch = search.trim();

    if (trimmedSearch) filters.push({ label: "Recherche", value: `« ${trimmedSearch} »` });
    if (quantityFilter !== "all") {
      filters.push({
        label: "Quantité",
        value: quantityFilterOptions.find((option) => option.value === quantityFilter)?.label ?? quantityFilter,
      });
    }
    if (ageFilter !== "all") {
      filters.push({
        label: "Date d’ajout",
        value: ageFilterOptions.find((option) => option.value === ageFilter)?.label ?? ageFilter,
      });
    }

    return filters;
  }, [search, quantityFilter, ageFilter]);

  function resetFilters() {
    setSearch("");
    setQuantityFilter("all");
    setAgeFilter("all");
    setSorting([{ id: "createdAt", desc: true }]);
  }

  function handleSortChange(value: string) {
    const option = sortOptions.find((entry) => entry.value === value);
    if (!option) return;

    const [id, direction] = option.value.split(":");
    setSorting([{ id, desc: direction === "desc" }]);
  }

  function exportStockCsv() {
    if (exportItems.length === 0) {
      toast.info("Aucun article à exporter avec ces filtres.");
      return;
    }

    const columns = [
      "Référence",
      "Titre",
      "Catégorie",
      "Quantité",
      "Date d’ajout",
      "Ajouté par",
    ];
    const rows = exportItems.map((item) => [
      item.reference,
      item.title,
      item.category ?? "",
      item.quantity,
      formatExportDate(item.createdAt),
      displayName(item.createdBy),
    ]);

    downloadCsvFile(
      `stock-reserve-${new Date().toISOString().slice(0, 10)}.csv`,
      columns,
      rows,
      { filters: exportFilters, sortLabel, customSort: hasNonDefaultSorting },
    );
    toast.success(`${exportItems.length} article(s) exporté(s) en CSV.`);
  }

  async function exportStockPdf() {
    if (exportItems.length === 0) {
      toast.info("Aucun article à exporter avec ces filtres.");
      return;
    }

    try {
      await downloadPdfReport({
        fileName: `stock-reserve-${new Date().toISOString().slice(0, 10)}.pdf`,
        title: "La presse réserve",
        subtitle: "Intermarché Vaux Le Pénil",
        columns: ["Référence", "Titre", "Catégorie", "Qté", "Date d’ajout", "Ajouté par"],
        rows: exportItems.map((item) => [
          item.reference,
          item.title,
          item.category?.trim() || "Sans catégorie",
          item.quantity,
          formatExportDate(item.createdAt),
          displayName(item.createdBy),
        ]),
        monoColumnIndices: [0],
        filters: exportFilters,
        sortLabel,
        customSort: hasNonDefaultSorting,
        resultLabel: `${exportItems.length.toLocaleString("fr-FR")} article(s) actif(s) inclus dans cet export.`,
      });
      toast.success(`${exportItems.length} article(s) exporté(s) en PDF.`);
    } catch (error) {
      toast.error("Impossible de générer le PDF.", {
        description: getErrorMessage(error),
      });
    }
  }

  async function handleAdd(values: CreateStockItemRequest) {
    try {
      await createMutation.mutateAsync(values);
      setAddOpen(false);
      setSorting([{ id: "createdAt", desc: true }]);
      toast.success("Article ajouté au stock.");
    } catch (error) {
      toast.error("Impossible d'ajouter l'article.", {
        description: getErrorMessage(error),
      });
    }
  }

  async function handleUpdateData(values: UpdateStockItemDataRequest) {
    const currentItem = editingItem;
    if (!currentItem) return;

    const changes: string[] = [];
    if (currentItem.reference !== values.reference) {
      changes.push(`Référence : ${currentItem.reference} → ${values.reference}`);
    }
    if (currentItem.title !== values.title) {
      changes.push(`Titre : ${currentItem.title} → ${values.title}`);
    }
    if (currentItem.quantity !== values.newQuantity) {
      changes.push(`Quantité : ${currentItem.quantity} → ${values.newQuantity}`);
    }

    if (changes.length === 0) {
      setEditingItem(null);
      toast.info("Aucune modification détectée.", {
        description: "Les données de cet article sont déjà à jour.",
      });
      return;
    }

    try {
      await updateDataMutation.mutateAsync({
        itemId: currentItem.id,
        payload: values,
      });
      setEditingItem(null);
      toast.success("Article mis à jour avec succès.", {
        description: changes.join(" · "),
      });
    } catch (error) {
      toast.error("Impossible de modifier cet article.", {
        description: getErrorMessage(error),
      });
    }
  }

  async function handleArchive(values: ArchiveStockItemRequest) {
    if (!archivingItem) return;

    if (archivingItem.quantity > 0) {
      toast.error("Impossible d'archiver cet article.", {
        description:
          "Ramenez d'abord la quantité à zéro en enregistrant une modification de stock.",
      });
      return;
    }

    try {
      await archiveMutation.mutateAsync({
        itemId: archivingItem.id,
        payload: values,
      });
      setArchivingItem(null);
      toast.success("Article archivé.");
    } catch (error) {
      toast.error("Impossible d'archiver cet article.", {
        description: getErrorMessage(error),
      });
    }
  }

  function openQuantityDialogFromArchive() {
    if (!archivingItem) return;
    const item = archivingItem;
    setArchivingItem(null);
    setEditingItem(item);
  }

  return (
    <main className="w-full max-w-[1600px] space-y-5 px-4">
      <header className="flex flex-col gap-3 pt-7 sm:flex-row sm:items-center sm:justify-between">
        <div className="mb-6 space-y-1">
          <div className="flex items-center gap-2">
            <ArchiveIcon className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Gestion de la presse
            </p>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">La réserve</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Retrouvez et gérez les articles actuellement conservés en réserve.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <Button type="button" variant="outline" onClick={exportStockCsv} disabled={!canExport}>
            <FileSpreadsheet className="mr-2 size-4" aria-hidden="true" />
            Exporter CSV
          </Button>
          <Button type="button" variant="outline" onClick={exportStockPdf} disabled={!canExport}>
            <FileDown className="mr-2 size-4" aria-hidden="true" />
            Exporter PDF
          </Button>
          <Button onClick={() => setAddOpen(true)} className="shrink-0">
            <Plus className="mr-2 size-4" aria-hidden="true" />
            Ajouter un article
          </Button>
        </div>
      </header>

      <section
        aria-label="Résumé du stock"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <Card className="pt-0 pb-0 sm:pb-4 sm:pt-4">
          <CardContent className="flex flex-row items-center gap-3 p-3 sm:flex-col sm:items-center">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Package className="size-4" aria-hidden="true" />
            </span>
            <div className="flex w-full min-w-0 items-center justify-between sm:flex-col">
              <p className="text-xs text-muted-foreground">Références actives</p>
              <p className="text-xl font-semibold tabular-nums">
                {(stockQuery.data?.total ?? items.length).toLocaleString("fr-FR")}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="pt-0 pb-0 sm:pb-4 sm:pt-4">
          <CardContent className="flex flex-row items-center gap-3 p-3 sm:flex-col sm:items-center">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ArrowDownUp className="size-4" aria-hidden="true" />
            </span>
            <div className="flex w-full min-w-0 items-center justify-between sm:flex-col">
              <p className="text-xs text-muted-foreground">Exemplaires en réserve</p>
              <p className="text-xl font-semibold tabular-nums">
                {totalUnits.toLocaleString("fr-FR")}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="pt-0 pb-0 sm:pb-4 sm:pt-4">
          <CardContent className="flex flex-row items-center gap-3 p-3 sm:flex-col sm:items-center">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Archive className="size-4" aria-hidden="true" />
            </span>
            <div className="flex w-full min-w-0 items-center justify-between sm:flex-col">
              <p className="text-xs text-muted-foreground">Ajoutés ces 30 derniers jours</p>
              <p className="text-xl font-semibold tabular-nums">
                {addedLast30Days.toLocaleString("fr-FR")}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section
        aria-label="Recherche, filtres et tri du stock"
        className="space-y-3 rounded-xl border bg-card p-3 shadow-sm sm:p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div className="min-w-0 space-y-1.5 sm:col-span-2 xl:col-span-2">
            <label htmlFor="stock-search" className="text-xs font-medium text-muted-foreground">
              Rechercher un article
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="stock-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Titre, référence, catégorie ou employé…"
                className="h-10 pl-9 pr-9"
                aria-label="Rechercher dans le stock"
              />
              {search.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
                  onClick={() => setSearch("")}
                  aria-label="Effacer la recherche"
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-1.5">
            <label htmlFor="stock-quantity-filter" className="text-xs font-medium text-muted-foreground">
              Filtrer par quantité
            </label>
            <Select
              value={quantityFilter}
              onValueChange={(value) => setQuantityFilter((value ?? "all") as QuantityFilterValue)}
            >
              <SelectTrigger id="stock-quantity-filter" className="h-10 w-full">
                <SelectValue>
                  {(value: string | null) =>
                    quantityFilterOptions.find((option) => option.value === value)?.label
                      ?? "Toutes les quantités"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {quantityFilterOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 space-y-1.5">
            <label htmlFor="stock-age-filter" className="text-xs font-medium text-muted-foreground">
              Filtrer par date d’ajout
            </label>
            <Select
              value={ageFilter}
              onValueChange={(value) => setAgeFilter((value ?? "all") as AgeFilterValue)}
            >
              <SelectTrigger id="stock-age-filter" className="h-10 w-full">
                <SelectValue>
                  {(value: string | null) =>
                    ageFilterOptions.find((option) => option.value === value)?.label
                      ?? "Toutes les dates"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {ageFilterOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="min-w-0 space-y-1.5">
            <label htmlFor="stock-sort" className="text-xs font-medium text-muted-foreground">
              Trier les résultats
            </label>
            <Select
              value={currentSortValue}
              onValueChange={(value) => {
                if (value) handleSortChange(value);
              }}
            >
              <SelectTrigger id="stock-sort" className="h-10 w-full">
                <SelectValue>
                  {(value: string | null) => getSortLabel((value ?? "createdAt:desc") as SortValue)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {filteredItems.length.toLocaleString("fr-FR")} résultat
            {filteredItems.length > 1 ? "s" : ""} sur {items.length.toLocaleString("fr-FR")} article
            {items.length > 1 ? "s" : ""}
          </p>

          {(hasActiveFilters || hasNonDefaultSorting) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start sm:self-auto"
              onClick={resetFilters}
            >
              <X className="mr-1 size-3.5" aria-hidden="true" />
              Réinitialiser les filtres et le tri
            </Button>
          )}
        </div>
      </section>

      {stockQuery.isLoading && (
        <div className="rounded-lg border p-8 text-center text-sm text-muted-foreground" role="status">
          Chargement du stock…
        </div>
      )}

      {stockQuery.isError && (
        <div className="flex flex-col items-center gap-3 rounded-lg border p-8 text-center">
          <p className="text-sm text-destructive">Impossible de charger le stock.</p>
          <p className="text-sm text-muted-foreground">{getErrorMessage(stockQuery.error)}</p>
          <Button type="button" variant="outline" onClick={() => void stockQuery.refetch()}>
            Réessayer
          </Button>
        </div>
      )}

      {!stockQuery.isLoading && !stockQuery.isError && (
        <StockItemsTable
          items={filteredItems}
          sorting={sorting}
          onSortingChange={setSorting}
          onView={setViewingItem}
          onEditQuantity={setEditingItem}
          onArchive={setArchivingItem}
          onResetFilters={resetFilters}
          hasActiveFilters={hasActiveFilters}
        />
      )}

      <StockItemFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onSubmit={handleAdd}
        isSubmitting={createMutation.isPending}
      />

      <EditDataDialog
        open={!!editingItem}
        onOpenChange={(open: boolean) => {
          if (!open) setEditingItem(null);
        }}
        item={editingItem}
        onSubmit={handleUpdateData}
        isSubmitting={updateDataMutation.isPending}
      />

      <ArchiveStockItemDialog
        open={!!archivingItem}
        onOpenChange={(open) => {
          if (!open) setArchivingItem(null);
        }}
        item={archivingItem}
        onSubmit={handleArchive}
        onRequestQuantityChange={openQuantityDialogFromArchive}
        isSubmitting={archiveMutation.isPending}
      />

      <StockItemDetailsDialog
        open={!!viewingItem}
        onOpenChange={(open) => {
          if (!open) setViewingItem(null);
        }}
        item={viewingItem}
      />
    </main>
  );
}
