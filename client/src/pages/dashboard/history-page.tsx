import { useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  Download,
  FileText,
  History,
  MoreHorizontal,
  PackagePlus,
  PencilLine,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { StockItemEvent } from "@anasnejmi/press-stock-contracts";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import type {
  ColumnDef,
  ColumnFiltersState,
  PaginationState,
  Row,
  SortingState,
} from "@tanstack/react-table";

import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useStockItemEvents } from "../../features/stock/hooks/stock.queries";
import { HistoryEventDetailsDialog } from "../../features/stock/history/history-event-details-dialog";
import {
  eventBadgeClasses,
  eventLabels,
  formatEventDate,
  getActorName,
  getEventReasonLabel,
  getEventSearchText,
  getEventSummary,
} from "../../features/stock/history/history-utils";
import {
  getEventChangeEntries,
  getEventChangeSummary,
} from "../../features/stock/history/history-event-changes";

const PAGE_SIZE = 20;

type DatePreset = "all" | "24h" | "7d" | "30d" | "custom";
type SortPreset = "newest" | "oldest" | "article" | "employee";

const historyFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: {
    equalsString: filterFn_equalsString,
  },
});

const historyColumns: Array<ColumnDef<typeof historyFeatures, StockItemEvent>> = [
  {
    id: "createdAt",
    accessorFn: (event) => new Date(event.createdAt).getTime(),
    header: "Date",
    sortFn: (rowA, rowB, columnId) =>
      (rowA.getValue<number>(columnId) ?? 0) - (rowB.getValue<number>(columnId) ?? 0),
    filterFn: (row, columnId, filterValue) => {
      const range = filterValue as { from?: number; to?: number } | undefined;
      const timestamp = row.getValue<number>(columnId);
      if (!Number.isFinite(timestamp)) return false;
      if (!range) return true;
      return (range.from === undefined || timestamp >= range.from)
        && (range.to === undefined || timestamp <= range.to);
    },
  },
  {
    id: "itemTitle",
    accessorFn: (event) => event.item.title,
    header: "Article",
    sortFn: (rowA, rowB, columnId) =>
      String(rowA.getValue(columnId) ?? "").localeCompare(
        String(rowB.getValue(columnId) ?? ""),
        "fr",
        { sensitivity: "base" },
      ),
  },
  {
    id: "type",
    accessorFn: (event) => event.type,
    header: "Opération",
    filterFn: "equalsString",
  },
  {
    id: "actorId",
    accessorFn: (event) => event.actor.id,
    header: "Collaborateur",
    filterFn: "equalsString",
    sortFn: (rowA, rowB) => getActorName(rowA.original).localeCompare(
      getActorName(rowB.original),
      "fr",
      { sensitivity: "base" },
    ),
  },
  {
    id: "changes",
    accessorFn: (event) => getEventChangeSummary(event),
    header: "Changements",
    enableSorting: false,
  },
  {
    id: "reason",
    accessorFn: (event) => getEventReasonLabel(event),
    header: "Motif",
    enableSorting: false,
  },
];

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Une erreur inattendue est survenue.";
}

function getSortState(preset: SortPreset): SortingState {
  switch (preset) {
    case "oldest":
      return [{ id: "createdAt", desc: false }];
    case "article":
      return [{ id: "itemTitle", desc: false }];
    case "employee":
      return [{ id: "actorId", desc: false }];
    case "newest":
    default:
      return [{ id: "createdAt", desc: true }];
  }
}

function quoteCsv(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  note: string;
  icon: typeof History;
  tone?: "default" | "emerald" | "sky" | "amber" | "violet";
}) {
  const iconTone = {
    default: "bg-muted text-muted-foreground",
    emerald: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    sky: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
    amber: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    violet: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  }[tone];

  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-3.5 sm:p-4">
        <div className={`rounded-lg p-2 ${iconTone}`}>
          <Icon className="size-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold leading-none tabular-nums">{value}</p>
          <p className="mt-1.5 text-xs text-muted-foreground">{note}</p>
        </div>
      </CardContent>
    </Card>
  );
}

async function copyText(value: string, successMessage: string) {
  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error("La copie n'est pas disponible dans ce navigateur.");
    }
    await navigator.clipboard.writeText(value);
    toast.success(successMessage);
  } catch (error) {
    toast.error(getErrorMessage(error));
  }
}

function EventChangesList({ event }: { event: StockItemEvent }) {
  const changes = getEventChangeEntries(event);

  if (changes.length === 0) {
    return <span className="text-sm text-muted-foreground">—</span>;
  }

  return (
    <div className="min-w-0 space-y-1.5">
      {changes.map((change) => (
        <div
          key={change.field}
          className="min-w-0 rounded-md border border-border/60 bg-muted/30 px-2.5 py-2"
        >
          <p className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground">
            {change.label}
          </p>
          <div className="flex min-w-0 flex-col items-start gap-1 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:gap-1.5">
            <span className="max-w-full break-all rounded bg-background px-2 py-1 text-foreground">
              {change.before}
            </span>
            <span aria-hidden="true" className="text-muted-foreground">
              →
            </span>
            <span className="max-w-full break-all rounded bg-primary/10 px-2 py-1 font-medium text-foreground">
              {change.after}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function EventActionsMenu({
  event,
  onOpenDetails,
}: {
  event: StockItemEvent;
  onOpenDetails: (event: StockItemEvent) => void;
}) {
  return (
    <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 shrink-0"
              aria-label={`Actions pour ${event.item.title}`}
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={() => onOpenDetails(event)}>
            <FileText className="mr-2 size-4" /> Voir les détails
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => void copyText(event.id, "Identifiant de l'événement copié.")}>
            <Copy className="mr-2 size-4" /> Copier l'identifiant
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void copyText(event.item.reference, "Référence copiée.")}>
            <Copy className="mr-2 size-4" /> Copier la référence
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void copyText(getEventSummary(event), "Récapitulatif copié.")}>
            <FileText className="mr-2 size-4" /> Copier le récapitulatif
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function HistoryPage() {
  const historyQuery = useStockItemEvents();
  const events = historyQuery.data?.events ?? [];

  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<StockItemEvent | null>(null);

  const actors = useMemo(() => {
    const unique = new Map<string, string>();
    for (const event of events) {
      unique.set(event.actor.id, getActorName(event));
    }
    return [...unique.entries()].sort((a, b) =>
      a[1].localeCompare(b[1], "fr", { sensitivity: "base" }),
    );
  }, [events]);

  const typeFilter = String(
    columnFilters.find((filter) => filter.id === "type")?.value ?? "ALL",
  );
  const actorFilter = String(
    columnFilters.find((filter) => filter.id === "actorId")?.value ?? "ALL",
  );

  function updateColumnFilter(id: string, value: unknown | undefined) {
    setColumnFilters((current) => {
      const withoutCurrent = current.filter((filter) => filter.id !== id);
      return value === undefined
        ? withoutCurrent
        : [...withoutCurrent, { id, value }];
    });
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  }

  function applyDatePreset(value: DatePreset) {
    setDatePreset(value);
    setPagination((current) => ({ ...current, pageIndex: 0 }));

    if (value === "all") {
      updateColumnFilter("createdAt", undefined);
      return;
    }

    if (value === "custom") {
      applyCustomDateRange(dateFrom, dateTo);
      return;
    }

    const now = Date.now();
    const duration = value === "24h"
      ? 24 * 60 * 60 * 1000
      : value === "7d"
        ? 7 * 24 * 60 * 60 * 1000
        : 30 * 24 * 60 * 60 * 1000;

    updateColumnFilter("createdAt", { from: now - duration, to: now });
  }

  function applyCustomDateRange(from: string, to: string) {
    if (from && to && from > to) {
      updateColumnFilter("createdAt", { from: Number.MAX_SAFE_INTEGER, to: 0 });
      return;
    }

    const fromDate = from ? new Date(`${from}T00:00:00`).getTime() : undefined;
    const toDate = to ? new Date(`${to}T23:59:59.999`).getTime() : undefined;

    if (fromDate === undefined && toDate === undefined) {
      updateColumnFilter("createdAt", undefined);
    } else {
      updateColumnFilter("createdAt", { from: fromDate, to: toDate });
    }
  }

  function handleDateFromChange(value: string) {
    setDateFrom(value);
    setDatePreset("custom");
    applyCustomDateRange(value, dateTo);
  }

  function handleDateToChange(value: string) {
    setDateTo(value);
    setDatePreset("custom");
    applyCustomDateRange(dateFrom, value);
  }

  const table = useTable(
    {
      features: historyFeatures,
      columns: historyColumns,
      data: events,
      state: {
        globalFilter,
        columnFilters,
        sorting,
        pagination,
      },
      onGlobalFilterChange: setGlobalFilter,
      onColumnFiltersChange: setColumnFilters,
      onSortingChange: setSorting,
      onPaginationChange: setPagination,
      globalFilterFn: (row, _columnId, filterValue) => {
        const term = String(filterValue ?? "").trim().toLocaleLowerCase("fr-FR");
        return !term || `${getEventSearchText(row.original)} ${getEventChangeSummary(row.original)}`.toLocaleLowerCase("fr-FR").includes(term);
      },
    },
    (state) => state,
  );

  const stats = useMemo(() => {
    const now = Date.now();
    const last7Start = now - 7 * 24 * 60 * 60 * 1000;
    const previous7Start = now - 14 * 24 * 60 * 60 * 1000;
    const last7 = events.filter((event) => {
      const time = new Date(event.createdAt).getTime();
      return Number.isFinite(time) && time >= last7Start && time <= now;
    }).length;
    const previous7 = events.filter((event) => {
      const time = new Date(event.createdAt).getTime();
      return Number.isFinite(time) && time >= previous7Start && time < last7Start;
    }).length;
    const trend = last7 - previous7;
    const trendText = previous7 === 0
      ? (last7 === 0 ? "Aucune activité récente" : `+${last7} vs 7 jours précédents`)
      : `${trend > 0 ? "+" : ""}${trend} vs 7 jours précédents`;

    return {
      total: events.length,
      last7,
      trendText,
      created: events.filter((event) => event.type === "CREATED").length,
      modified: events.filter((event) => event.type === "DATA_MODIFIED").length,
      archived: events.filter((event) => event.type === "ARCHIVED").length,
      restored: events.filter((event) => event.type === "RESTORED").length,
      actorCount: new Set(events.map((event) => event.actor.id)).size,
      netQuantityDelta: events.reduce(
        (total, event) => total + (event.quantityDelta ?? 0),
        0,
      ),
    };
  }, [events]);

  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageRows = table.getRowModel().rows;
  const pageCount = table.getPageCount();
  const firstVisible = filteredCount === 0 ? 0 : pagination.pageIndex * PAGE_SIZE + 1;
  const lastVisible = Math.min((pagination.pageIndex + 1) * PAGE_SIZE, filteredCount);
  const customDateInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  function openDetails(event: StockItemEvent) {
    setSelectedEvent(event);
  }

  function clearFilters() {
    setGlobalFilter("");
    setColumnFilters([]);
    setDatePreset("all");
    setDateFrom("");
    setDateTo("");
    setPagination({ pageIndex: 0, pageSize: PAGE_SIZE });
  }

  function exportFilteredCsv() {
    const rows: StockItemEvent[] = table
      .getPrePaginatedRowModel()
      .rows.map((row: Row<typeof historyFeatures, StockItemEvent>) => row.original);
    if (rows.length === 0) {
      toast.info("Aucun événement à exporter avec ces filtres.");
      return;
    }

    const headers = [
      "Date",
      "Type",
      "Article",
      "Référence",
      "Collaborateur",
      "Quantité avant",
      "Quantité après",
      "Variation",
      "Référence avant",
      "Référence après",
      "Titre avant",
      "Titre après",
      "Catégorie avant",
      "Catégorie après",
      "Changements",
      "Motif",
      "Identifiant événement",
      "Identifiant article",
    ];
    const lines = rows.map((event: StockItemEvent) => [
      event.createdAt,
      eventLabels[event.type],
      event.item.title,
      event.item.reference,
      getActorName(event),
      event.quantityBefore,
      event.quantityAfter,
      event.quantityDelta,
      event.referenceBefore,
      event.referenceAfter,
      event.titleBefore,
      event.titleAfter,
      event.categoryBefore,
      event.categoryAfter,
      getEventChangeSummary(event),
      getEventReasonLabel(event),
      event.id,
      event.itemId,
    ].map(quoteCsv).join(";"));

    const csv = `\uFEFF${[headers.map(quoteCsv).join(";"), ...lines].join("\r\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `historique-stock-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success(`${rows.length} événement(s) exporté(s).`);
  }

  function handleSortChange(value: SortPreset) {
    table.setSorting(getSortState(value));
    table.setPageIndex(0);
  }

  const currentSort: SortPreset = sorting[0]?.id === "itemTitle"
    ? "article"
    : sorting[0]?.id === "actorId"
      ? "employee"
      : sorting[0]?.desc === false
        ? "oldest"
        : "newest";

  const selectedTypeLabel = typeFilter === "ALL"
    ? "Toutes les opérations"
    : eventLabels[typeFilter as StockItemEvent["type"]] ?? "Opération inconnue";

  const selectedActorLabel = actorFilter === "ALL"
    ? "Toute l'équipe"
    : actors.find(([id]) => id === actorFilter)?.[1] ?? "Collaborateur inconnu";

  const datePresetLabels: Record<DatePreset, string> = {
    all: "Toute période",
    "24h": "24 dernières heures",
    "7d": "7 derniers jours",
    "30d": "30 derniers jours",
    custom: "Période personnalisée",
  };

  const sortLabels: Record<SortPreset, string> = {
    newest: "Plus récents d'abord",
    oldest: "Plus anciens d'abord",
    article: "Article : A à Z",
    employee: "Collaborateur : A à Z",
  };

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 px-3 pb-8 sm:px-5 lg:px-6">
      <header className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-end sm:justify-between sm:pt-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <History className="size-4" aria-hidden="true" />
            Suivi des opérations
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Historique</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Retrouvez les opérations effectuées sur les articles de la réserve et consultez leur traçabilité.
          </p>
        </div>

        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void historyQuery.refetch()}
            disabled={historyQuery.isFetching}
          >
            <RefreshCw className={`mr-2 size-4 ${historyQuery.isFetching ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={exportFilteredCsv}
            disabled={historyQuery.isLoading || historyQuery.isError || filteredCount === 0}
          >
            <Download className="mr-2 size-4" />
            Exporter CSV
          </Button>
        </div>
      </header>

      {historyQuery.isLoading && (
        <div className="rounded-xl border p-10 text-center text-sm text-muted-foreground">
          Chargement de l'historique…
        </div>
      )}

      {historyQuery.isError && (
        <div className="flex flex-col items-center gap-3 rounded-xl border p-10 text-center">
          <History className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">Impossible de charger l'historique.</p>
            <p className="mt-1 text-sm text-muted-foreground">{getErrorMessage(historyQuery.error)}</p>
          </div>
          <Button type="button" variant="outline" onClick={() => void historyQuery.refetch()}>
            Réessayer
          </Button>
        </div>
      )}

      {!historyQuery.isLoading && !historyQuery.isError && (
        <>
          <section aria-label="Statistiques de l'historique" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <MetricCard label="Opérations" value={stats.total} note="Historique complet" icon={History} />
            <MetricCard label="7 derniers jours" value={stats.last7} note={stats.trendText} icon={Clock3} tone="sky" />
            <MetricCard label="Articles ajoutés" value={stats.created} note="Créations enregistrées" icon={PackagePlus} tone="emerald" />
            <MetricCard label="Modifications" value={stats.modified} note="Données ou quantités" icon={PencilLine} tone="sky" />
            <MetricCard label="Archivages" value={stats.archived} note="Articles retirés" icon={Archive} tone="amber" />
            <MetricCard label="Restaurations" value={stats.restored} note="Articles réintégrés" icon={ArchiveRestore} tone="violet" />
          </section>

          <section className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-muted/20 px-3 py-2.5 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="size-4" />
              <span>Collaborateurs concernés</span>
              <strong className="text-foreground tabular-nums">{stats.actorCount}</strong>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <ArrowDownUp className="size-4" />
              <span>Variation nette enregistrée</span>
              <strong className="text-foreground tabular-nums">
                {stats.netQuantityDelta > 0 ? "+" : ""}{stats.netQuantityDelta} unité(s)
              </strong>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border p-3 sm:p-4" aria-label="Recherche et filtres">
            <div className="grid gap-3 lg:grid-cols-[minmax(260px,1.7fr)_repeat(3,minmax(150px,1fr))]">
              <div className="space-y-1.5">
                <label htmlFor="history-search" className="text-xs font-medium text-muted-foreground">
                  Recherche globale
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="history-search"
                    value={globalFilter}
                    onChange={(event) => {
                      setGlobalFilter(event.target.value);
                      setPagination((current) => ({ ...current, pageIndex: 0 }));
                    }}
                    placeholder="Article, référence, personne, motif, ID…"
                    className="h-10 pl-9 pr-9"
                  />
                  {globalFilter && (
                    <button
                      type="button"
                      onClick={() => setGlobalFilter("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted"
                      aria-label="Effacer la recherche"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Type d'opération</label>
                <Select
                  value={typeFilter}
                  onValueChange={(value) => updateColumnFilter("type", !value || value === "ALL" ? undefined : value)}
                >
                  <SelectTrigger className="h-10"><SelectValue>{selectedTypeLabel}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Toutes les opérations</SelectItem>
                    <SelectItem value="CREATED">Article ajouté</SelectItem>
                    <SelectItem value="DATA_MODIFIED">Données modifiées</SelectItem>
                    <SelectItem value="ARCHIVED">Article archivé</SelectItem>
                    <SelectItem value="RESTORED">Article restauré</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Collaborateur</label>
                <Select
                  value={actorFilter}
                  onValueChange={(value) => updateColumnFilter("actorId", !value || value === "ALL" ? undefined : value)}
                >
                  <SelectTrigger className="h-10"><SelectValue>{selectedActorLabel}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Toute l'équipe</SelectItem>
                    {actors.map(([id, name]) => (
                      <SelectItem key={id} value={id}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Période</label>
                <Select value={datePreset} onValueChange={(value) => applyDatePreset((value ?? "all") as DatePreset)}>
                  <SelectTrigger className="h-10"><SelectValue>{datePresetLabels[datePreset]}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toute période</SelectItem>
                    <SelectItem value="24h">24 dernières heures</SelectItem>
                    <SelectItem value="7d">7 derniers jours</SelectItem>
                    <SelectItem value="30d">30 derniers jours</SelectItem>
                    <SelectItem value="custom">Période personnalisée</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {datePreset === "custom" && (
              <div className="grid gap-3 rounded-lg bg-muted/30 p-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="history-date-from" className="text-xs font-medium text-muted-foreground">Du</label>
                  <Input
                    id="history-date-from"
                    type="date"
                    value={dateFrom}
                    max={dateTo || undefined}
                    onChange={(event) => handleDateFromChange(event.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="history-date-to" className="text-xs font-medium text-muted-foreground">Au</label>
                  <Input
                    id="history-date-to"
                    type="date"
                    value={dateTo}
                    min={dateFrom || undefined}
                    onChange={(event) => handleDateToChange(event.target.value)}
                    className="h-9"
                  />
                </div>
                {customDateInvalid && (
                  <p className="text-xs text-destructive sm:col-span-2">
                    La date de début doit être antérieure ou égale à la date de fin.
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="grid gap-1.5 sm:w-64">
                <label className="text-xs font-medium text-muted-foreground">Ordre d'affichage</label>
                <Select value={currentSort} onValueChange={(value) => handleSortChange((value ?? "newest") as SortPreset)}>
                  <SelectTrigger className="h-9"><SelectValue>{sortLabels[currentSort]}</SelectValue></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Plus récents d'abord</SelectItem>
                    <SelectItem value="oldest">Plus anciens d'abord</SelectItem>
                    <SelectItem value="article">Article : A à Z</SelectItem>
                    <SelectItem value="employee">Collaborateur : A à Z</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground tabular-nums">{filteredCount}</strong> résultat(s)
                  {events.length > 0 && ` sur ${events.length}`}
                </p>
                <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="mr-1.5 size-3.5" /> Réinitialiser
                </Button>
              </div>
            </div>
          </section>

          {events.length === 0 ? (
            <div className="rounded-xl border p-10 text-center">
              <History className="mx-auto mb-3 size-8 text-muted-foreground" />
              <p className="font-medium">Aucune activité enregistrée</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Les créations, modifications, archivages et restaurations apparaîtront ici.
              </p>
            </div>
          ) : filteredCount === 0 ? (
            <div className="rounded-xl border p-10 text-center">
              <Search className="mx-auto mb-3 size-8 text-muted-foreground" />
              <p className="font-medium">Aucun résultat</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Modifiez la recherche ou les filtres pour afficher des événements.
              </p>
              <Button type="button" variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                Effacer les filtres
              </Button>
            </div>
          ) : (
            <>
              {/* Grand écran : tableau à largeur maîtrisée. Les écrans plus étroits utilisent les cartes ci-dessous. */}
              <div className="hidden overflow-hidden rounded-xl border xl:block">
                <div className="overflow-x-auto">
                  <Table className="w-full min-w-[1160px] table-fixed">
                    <TableHeader>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id} className="bg-muted/40 hover:bg-muted/40">
                          {headerGroup.headers.map((header) => (
                            <TableHead
                              key={header.id}
                              className={`whitespace-nowrap ${({
                                createdAt: "w-[145px]",
                                itemTitle: "w-[190px]",
                                type: "w-[135px]",
                                actorId: "w-[145px]",
                                changes: "w-[320px]",
                                reason: "w-[180px]",
                              } as Record<string, string>)[header.id] ?? ""}`}
                            >
                              {header.isPlaceholder ? null : header.column.getCanSort() ? (
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1.5 font-medium hover:text-foreground"
                                  onClick={() => {
                                    const current = header.column.getIsSorted();
                                    header.column.toggleSorting(current === "asc");
                                  }}
                                >
                                  {String(header.column.columnDef.header)}
                                  {header.column.getIsSorted() === "asc" ? (
                                    <ArrowUp className="size-3.5" />
                                  ) : header.column.getIsSorted() === "desc" ? (
                                    <ArrowDown className="size-3.5" />
                                  ) : (
                                    <ArrowDownUp className="size-3.5 opacity-40" />
                                  )}
                                </button>
                              ) : (
                                String(header.column.columnDef.header)
                              )}
                            </TableHead>
                          ))}
                          <TableHead className="w-11 px-2"><span className="sr-only">Actions</span></TableHead>
                        </TableRow>
                      ))}
                    </TableHeader>
                    <TableBody>
                      {pageRows.map((row) => {
                        const event = row.original;
                        return (
                          <TableRow
                            key={event.id}
                            tabIndex={0}
                            aria-label={`Afficher les détails : ${eventLabels[event.type]} — ${event.item.title}`}
                            className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                            onClick={() => openDetails(event)}
                            onKeyDown={(keyEvent) => {
                              if (keyEvent.key === "Enter" || keyEvent.key === " ") {
                                keyEvent.preventDefault();
                                openDetails(event);
                              }
                            }}
                          >
                            <TableCell className="align-top whitespace-nowrap text-sm text-muted-foreground">
                              {formatEventDate(event.createdAt)}
                            </TableCell>
                            <TableCell className="align-top">
                              <p className="truncate font-medium" title={event.item.title}>{event.item.title}</p>
                              <p className="mt-0.5 break-all text-xs text-muted-foreground">{event.item.reference}</p>
                            </TableCell>
                            <TableCell className="align-top">
                              <Badge variant="outline" className={eventBadgeClasses[event.type]}>
                                {eventLabels[event.type]}
                              </Badge>
                            </TableCell>
                            <TableCell className="align-top whitespace-normal break-words text-sm">
                              {getActorName(event)}
                            </TableCell>
                            <TableCell className="align-top whitespace-normal p-2">
                              <EventChangesList event={event} />
                            </TableCell>
                            <TableCell className="align-top whitespace-normal break-words text-sm text-muted-foreground">
                              {getEventReasonLabel(event)}
                            </TableCell>
                            <TableCell className="w-11 align-top px-2">
                              <EventActionsMenu event={event} onOpenDetails={openDetails} />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Mobile et tablette : cartes tactiles pour éviter un tableau trop serré */}
              <div className="space-y-2.5 xl:hidden">
                {pageRows.map((row) => {
                  const event = row.original;
                  return (
                    <Card key={event.id} className="overflow-hidden">
                      <CardContent className="flex items-start gap-2 p-3">
                        <button
                          type="button"
                          className="min-w-0 flex-1 space-y-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => openDetails(event)}
                          aria-label={`Voir les détails de ${event.item.title} — ${eventLabels[event.type]}`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className={eventBadgeClasses[event.type]}>
                              {eventLabels[event.type]}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{formatEventDate(event.createdAt)}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{event.item.title}</p>
                            <p className="truncate text-xs text-muted-foreground">{event.item.reference}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span>{getActorName(event)}</span>
                          </div>
                          <div className="min-w-0 space-y-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Changements
                            </p>
                            <EventChangesList event={event} />
                          </div>
                          {event.reasonCode && (
                            <p className="line-clamp-2 text-xs text-muted-foreground">
                              Motif : {getEventReasonLabel(event)}
                            </p>
                          )}
                        </button>
                        <EventActionsMenu event={event} onOpenDetails={openDetails} />
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Pagination partagée par les vues desktop et mobile */}
              <div className="flex flex-col gap-3 rounded-lg border px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Affichage de <strong className="text-foreground tabular-nums">{firstVisible}–{lastVisible}</strong>
                  {" sur "}
                  <strong className="text-foreground tabular-nums">{filteredCount}</strong> événement(s)
                  <span className="ml-2">· {PAGE_SIZE} par page</span>
                </p>
                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <span className="text-xs text-muted-foreground">
                    Page {pagination.pageIndex + 1} sur {Math.max(pageCount, 1)}
                  </span>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-8"
                      onClick={() => table.previousPage()}
                      disabled={!table.getCanPreviousPage()}
                      aria-label="Page précédente"
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-8"
                      onClick={() => table.nextPage()}
                      disabled={!table.getCanNextPage()}
                      aria-label="Page suivante"
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}

      <HistoryEventDetailsDialog
        event={selectedEvent}
        open={selectedEvent !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null);
        }}
      />
    </main>
  );
}
