import { useMemo, useState } from "react";
import type { SortingState } from "@tanstack/react-table";
import { differenceInCalendarDays } from "date-fns";
import { Archive, ArrowDownUp, Package, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { ArchiveStockItemDialog } from "./components/archive-stock-item-dialog";
import { EditQuantityDialog } from "./components/edit-quantity-dialog";
import { StockItemDetailsDialog } from "./components/stock-item-details-dialog";
import { StockItemFormDialog } from "./components/stock-item-form-dialog";
import { StockItemsTable } from "./components/stock-items-table";
import { mockEmployees, mockStockItems } from "./mock-data";
import type { ArchiveStockItemFormValues, StockItemFormValues, UpdateStockQuantityFormValues } from "./schemas";
import type { StockItem } from "./types";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/auth/auth-context";

const quantityFilterOptions = [
  { value: "all", label: "Toutes les quantités" },
  { value: "zero", label: "Stock à zéro" },
  { value: "low", label: "1 à 5 unités" },
  { value: "medium", label: "6 à 10 unités" },
  { value: "high", label: "Plus de 10 unités" },
] as const;

const ageFilterOptions = [
  { value: "all", label: "Toutes les dates" },
  { value: "7", label: "Ajoutés ces 7 derniers jours" },
  { value: "30", label: "Ajoutés ces 30 derniers jours" },
  { value: "90", label: "Ajoutés ces 90 derniers jours" },
  { value: "older", label: "Plus de 90 jours" },
] as const;

const sortOptions = [
  { value: "createdAt:desc", label: "Plus récents" },
  { value: "createdAt:asc", label: "Plus anciens" },
  { value: "title:asc", label: "Titre : A à Z" },
  { value: "title:desc", label: "Titre : Z à A" },
  { value: "reference:asc", label: "Référence : A à Z" },
  { value: "quantity:desc", label: "Quantité : décroissante" },
  { value: "quantity:asc", label: "Quantité : croissante" },
] as const;

const displayName = (employee: { firstName: string; lastName: string | null }) =>
  [employee.firstName, employee.lastName].filter(Boolean).join(" ");

export default function StockPage() {
  const {user} = useAuth();
  const [items, setItems] = useState<StockItem[]>(mockStockItems);
  const [archivedCount, setArchivedCount] = useState(0);

  const [search, setSearch] = useState("");
  const [quantityFilter, setQuantityFilter] = useState("all");
  const [ageFilter, setAgeFilter] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);

  const [addOpen, setAddOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);
  const [archivingItem, setArchivingItem] = useState<StockItem | null>(null);
  const [viewingItem, setViewingItem] = useState<StockItem | null>(null);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr");
    const now = new Date();

    return items.filter((item) => {
      const employeeName = displayName(item.createdBy).toLocaleLowerCase("fr");
      const matchesSearch = !normalizedSearch || [
        item.reference,
        item.title,
        item.category,
        employeeName,
      ].some((value) => value.toLocaleLowerCase("fr").includes(normalizedSearch));

      const matchesQuantity =
        quantityFilter === "all" ||
        (quantityFilter === "zero" && item.quantity === 0) ||
        (quantityFilter === "low" && item.quantity >= 1 && item.quantity <= 5) ||
        (quantityFilter === "medium" && item.quantity >= 6 && item.quantity <= 10) ||
        (quantityFilter === "high" && item.quantity > 10);

      const ageInDays = differenceInCalendarDays(now, new Date(item.createdAt));
      const matchesAge =
        ageFilter === "all" ||
        (ageFilter === "7" && ageInDays <= 7) ||
        (ageFilter === "30" && ageInDays <= 30) ||
        (ageFilter === "90" && ageInDays <= 90) ||
        (ageFilter === "older" && ageInDays > 90);

      return matchesSearch && matchesQuantity && matchesAge;
    });
  }, [items, search, quantityFilter, ageFilter]);

  const totalUnits = items.reduce((total, item) => total + item.quantity, 0);
  const addedLast30Days = items.filter(
    (item) => differenceInCalendarDays(new Date(), new Date(item.createdAt)) <= 30,
  ).length;

  const currentSortValue = sorting[0]
    ? `${sorting[0].id}:${sorting[0].desc ? "desc" : "asc"}`
    : "createdAt:desc";

  function resetFilters() {
    setSearch("");
    setQuantityFilter("all");
    setAgeFilter("all");
    setSorting([{ id: "createdAt", desc: true }]);
  }

  function handleSortChange(value: string) {
    const [id, direction] = value.split(":");
    setSorting([{ id, desc: direction === "desc" }]);
  }

  function handleAdd(values: StockItemFormValues) {
    const duplicate = items.some(
      (item) => item.reference.toLocaleLowerCase() === values.reference.toLocaleLowerCase(),
    );

    if (duplicate) {
      toast.error("Cette référence existe déjà dans la réserve.");
      return;
    }

    const employee = mockEmployees.find((entry) => entry.id === values.employeeId);
    if (!employee) {
      toast.error("Employé introuvable.");
      return;
    }

    const newItem: StockItem = {
      id: crypto.randomUUID(),
      reference: values.reference,
      title: values.title,
      category: values.category,
      quantity: values.quantity,
      coverUrl: null,
      coverTone: "#526A79",
      createdAt: new Date().toISOString(),
      createdBy: employee,
    };

    setItems((current) => [newItem, ...current]);
    setAddOpen(false);
    setSorting([{ id: "createdAt", desc: true }]);
    toast.success("Article ajouté au stock.");
  }

  function handleUpdateQuantity(values: UpdateStockQuantityFormValues) {
    if (!editingItem) return;

    const employee = mockEmployees.find((entry) => entry.id === values.employeeId);
    if (!employee) {
      toast.error("Employé introuvable.");
      return;
    }

    const previousQuantity = editingItem.quantity;
    setItems((current) => current.map((item) => item.id === editingItem.id
      ? { ...item, quantity: values.quantity, updatedAt: new Date().toISOString(), updatedBy: employee }
      : item));

    setEditingItem(null);
    toast.success("Quantité mise à jour.", {
      description: `${previousQuantity} → ${values.quantity} unité(s) · ${values.reason}`,
    });
  }

  function handleArchive(values: ArchiveStockItemFormValues) {
    if (!archivingItem) return;

    if (archivingItem.quantity > 0) {
      toast.error("Impossible d'archiver cet article.", {
        description: "Pour cette maquette, ramenez d'abord la quantité à zéro.",
      });
      return;
    }

    const employee = mockEmployees.find((entry) => entry.id === values.employeeId);
    if (!employee) {
      toast.error("Employé introuvable.");
      return;
    }

    setItems((current) => current.filter((item) => item.id !== archivingItem.id));
    setArchivedCount((count) => count + 1);
    setArchivingItem(null);
    toast.success("Article archivé.", {
      description: `Opération effectuée par ${displayName(employee)} · ${values.reason}`,
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Bonjour {user?.firstName}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">La presse en réserve</h1>
          <p className="text-sm text-muted-foreground">
            Retrouvez et gérez les articles actuellement conservés en réserve.
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="w-full shrink-0 sm:w-auto">
          <Plus className="mr-2 size-4" />
          Ajouter un article
        </Button>
      </header>

      <section aria-label="Résumé du stock" className="grid gap-3 sm:grid-cols-3">
        <Card className="py-0 md:py-3">
          <CardContent className="flex items-center flex-row md:flex-col gap-3 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Package className="size-5" /></span>
            <div className="flex md:flex-col items-center justify-between md:justify-center w-full gap-3">
              <p className="text-xs text-muted-foreground">Références actives</p>
              <p className="text-2xl font-semibold tabular-nums">{items.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="py-0 md:py-3">
          <CardContent className="flex items-center flex-row md:flex-col gap-3 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><ArrowDownUp className="size-5" /></span>
            <div className="flex md:flex-col items-center justify-between md:justify-center w-full gap-3">
              <p className="text-xs text-muted-foreground">Exemplaires en réserve</p>
              <p className="text-2xl font-semibold tabular-nums">{totalUnits.toLocaleString("fr-FR")}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="py-0 md:py-3">
          <CardContent className="flex items-center flex-row md:flex-col gap-3 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Archive className="size-5" /></span>
            <div className="flex md:flex-col items-center justify-between md:justify-center w-full gap-3">
              <p className="text-xs text-muted-foreground">Ajoutées ces 30 derniers jours</p>
              <p className="text-2xl font-semibold tabular-nums">{addedLast30Days}</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher un titre, une référence, un employé…"
              className="h-10 pl-9 pr-9"
              aria-label="Rechercher dans le stock"
            />
            {search && (
              <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 size-8 -translate-y-1/2" onClick={() => setSearch("")} aria-label="Effacer la recherche">
                <X className="size-4" />
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:w-[440px]">
            <Select value={quantityFilter} onValueChange={(value) => setQuantityFilter(value ?? "all")}>
              <SelectTrigger aria-label="Filtrer par quantité"><SelectValue placeholder="Quantité" /></SelectTrigger>
              <SelectContent>
                {quantityFilterOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={ageFilter} onValueChange={(value) => setAgeFilter(value ?? "all")}>
              <SelectTrigger aria-label="Filtrer par date d'ajout"><SelectValue placeholder="Date d'ajout" /></SelectTrigger>
              <SelectContent>
                {ageFilterOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Trier par</span>
            <Select value={currentSortValue} onValueChange={(value) => value && handleSortChange(value)}>
              <SelectTrigger className="w-full sm:w-[220px]" aria-label="Trier les articles"><SelectValue /></SelectTrigger>
              <SelectContent>
                {sortOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
              </SelectContent>
            </Select>
            {(search || quantityFilter !== "all" || ageFilter !== "all") && (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                <X className="mr-1 size-3.5" /> Réinitialiser
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {filteredItems.length} article(s) affiché(s) sur {items.length}
            {archivedCount > 0 ? ` · ${archivedCount} archivé(s) pendant cette session` : ""}
          </p>
        </div>
      </section>

      <StockItemsTable
        items={filteredItems}
        sorting={sorting}
        onSortingChange={setSorting}
        onView={setViewingItem}
        onEditQuantity={setEditingItem}
        onArchive={setArchivingItem}
        onResetFilters={resetFilters}
      />

      <StockItemFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        employees={mockEmployees}
        onSubmit={handleAdd}
      />

      <EditQuantityDialog
        open={!!editingItem}
        onOpenChange={(open) => { if (!open) setEditingItem(null); }}
        item={editingItem}
        employees={mockEmployees}
        onSubmit={handleUpdateQuantity}
      />

      <ArchiveStockItemDialog
        open={!!archivingItem}
        onOpenChange={(open) => { if (!open) setArchivingItem(null); }}
        item={archivingItem}
        employees={mockEmployees}
        onSubmit={handleArchive}
      />

      <StockItemDetailsDialog
        open={!!viewingItem}
        onOpenChange={(open) => { if (!open) setViewingItem(null); }}
        item={viewingItem}
      />
    </div>
  );
}
