import { useMemo, useState } from "react";
import {
  ArchiveRestore,
  CalendarDays,
  CalendarRange,
  Clock3,
  FilterX,
  MoreHorizontal,
  Package,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { StockItem } from "@anasnejmi/press-stock-contracts";
import type { LucideIcon } from "lucide-react";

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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { getArchiveReasonLabel } from "../../features/stock/reason-options";
import {
  useArchivedStockItems,
  useRestoreStockItem,
} from "../../features/stock/hooks/stock.queries";

const PAGE_SIZE = 20;
const ALL = "__all__";
const NO_REASON = "__no_reason__" as const;
const NO_CATEGORY = "__no_category__" as const;

type PeriodFilter = "all" | "7d" | "30d" | "90d" | "365d";
type SortOption = "newest" | "oldest" | "title-asc" | "title-desc";

type ArchiveActor = NonNullable<StockItem["archivedBy"]>;
type ArchiveReasonCode = NonNullable<StockItem["archiveReasonCode"]>;
type ReasonFilterValue = ArchiveReasonCode | typeof NO_REASON;
type ReasonStyle = {
  border: string;
  badge: string;
  bar: string;
  soft: string;
};

// Colors are assigned from the stable reason code, not from its translated label.
// This keeps the same reason color even if its French label is later changed.
const REASON_PALETTE: ReasonStyle[] = [
  {
    border: "border-l-sky-500",
    badge: "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-200",
    bar: "bg-sky-500",
    soft: "bg-sky-500/10",
  },
  {
    border: "border-l-amber-500",
    badge: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200",
    bar: "bg-amber-500",
    soft: "bg-amber-500/10",
  },
  {
    border: "border-l-rose-500",
    badge: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200",
    bar: "bg-rose-500",
    soft: "bg-rose-500/10",
  },
  {
    border: "border-l-emerald-500",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
    bar: "bg-emerald-500",
    soft: "bg-emerald-500/10",
  },
  {
    border: "border-l-violet-500",
    badge: "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950 dark:text-violet-200",
    bar: "bg-violet-500",
    soft: "bg-violet-500/10",
  },
  {
    border: "border-l-cyan-500",
    badge: "border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-900 dark:bg-cyan-950 dark:text-cyan-200",
    bar: "bg-cyan-500",
    soft: "bg-cyan-500/10",
  },
  {
    border: "border-l-orange-500",
    badge: "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-200",
    bar: "bg-orange-500",
    soft: "bg-orange-500/10",
  },
  {
    border: "border-l-indigo-500",
    badge: "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-200",
    bar: "bg-indigo-500",
    soft: "bg-indigo-500/10",
  },
];

const NO_REASON_STYLE: ReasonStyle = {
  border: "border-l-slate-400",
  badge: "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200",
  bar: "bg-slate-400",
  soft: "bg-slate-500/10",
};

function getReasonStyle(reasonCode: string | null | undefined): ReasonStyle {
  if (!reasonCode) return NO_REASON_STYLE;

  // A deterministic hash means a reason keeps its color across renders and filters.
  let hash = 0;
  for (let index = 0; index < reasonCode.length; index += 1) {
    hash = (hash * 31 + reasonCode.charCodeAt(index)) | 0;
  }

  const paletteIndex = ((hash % REASON_PALETTE.length) + REASON_PALETTE.length) % REASON_PALETTE.length;
  return REASON_PALETTE[paletteIndex];
}

function getReasonLabel(reasonCode: string | null | undefined): string {
  if (!reasonCode) return "Motif non renseigné";

  const label = getArchiveReasonLabel(reasonCode);
  // Avoid exposing internal enum/code values when an older item has an unknown code.
  return label && label !== reasonCode ? label : "Autre motif";
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Une erreur inattendue est survenue.";
}

function getTimestamp(value: string | null | undefined): number | null {
  if (!value) return null;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

/**
 * Returns the saved archive quantity only when the API actually supplied a
 * valid integer. The shared Zod contract rejects missing values; this guard
 * also prevents a render crash if an old frontend bundle is still cached.
 */
function getSavedArchivedQuantity(item: StockItem): number | null {
  const value: unknown = item.archivedQuantity;
  if (
    item.archivedAt === null ||
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0
  ) {
    return null;
  }

  return value;
}

function formatDate(value: string | null | undefined): string {
  const timestamp = getTimestamp(value);
  if (timestamp === null) return "Date inconnue";

  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}

function displayName(actor: StockItem["archivedBy"]): string {
  if (!actor) return "Utilisateur inconnu";
  const name = [actor.firstName, actor.lastName].filter(Boolean).join(" ").trim();
  return name || "Utilisateur inconnu";
}

function getInitials(actor: ArchiveActor): string {
  const first = actor.firstName?.trim().charAt(0) ?? "";
  const last = actor.lastName?.trim().charAt(0) ?? "";
  return `${first}${last}`.toUpperCase() || "?";
}

function getLocalDateStart(dateValue: string): number | null {
  if (!dateValue) return null;
  const timestamp = new Date(`${dateValue}T00:00:00`).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function getLocalDateEnd(dateValue: string): number | null {
  if (!dateValue) return null;
  const timestamp = new Date(`${dateValue}T23:59:59.999`).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function StatCard({
  label,
  value,
  helper,
  icon: Icon,
}: {
  label: string;
  value: string;
  helper: string;
  icon: LucideIcon;
}) {
  return (
    <Card className="pt-4 pb-4">
      <CardContent className="flexitems-start justify-between gap-3">
        <div className="flex items-center w-full gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/20">
            <Icon className="size-4 text-primary-foreground" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex justify-between items-center w-full">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
          </div>
        </div>
        <p className="mt-1 text-xs text-muted-foreground text-end">{helper}</p>
      </CardContent>
    </Card>
  );
}

export default function ArchivePage() {
  const archivedQuery = useArchivedStockItems();
  const restoreMutation = useRestoreStockItem();

  const [itemToRestore, setItemToRestore] = useState<StockItem | null>(null);
  const [search, setSearch] = useState("");
  const [reasonFilter, setReasonFilter] = useState(ALL);
  const [userFilter, setUserFilter] = useState(ALL);
  const [categoryFilter, setCategoryFilter] = useState(ALL);
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [pageIndex, setPageIndex] = useState(0);

  // Keep the empty fallback array stable between renders.
  const items = useMemo(
    () => archivedQuery.data?.items ?? [],
    [archivedQuery.data?.items],
  );

  // Use the query snapshot timestamp as a stable reference point for
  // relative periods. This avoids calling Date.now() during render.
  const now = archivedQuery.dataUpdatedAt;

  const users = useMemo(() => {
    const userMap = new Map<string, { id: string; label: string }>();

    for (const item of items) {
      const actor = item.archivedBy;
      if (actor?.id) {
        userMap.set(actor.id, { id: actor.id, label: displayName(actor) });
      }
    }

    return Array.from(userMap.values()).sort((a, b) =>
      a.label.localeCompare(b.label, "fr"),
    );
  }, [items]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .map((item) => item.category?.trim())
            .filter((category): category is string => Boolean(category)),
        ),
      ).sort((a, b) => a.localeCompare(b, "fr")),
    [items],
  );

  const reasons = useMemo(() => {
    const codes = Array.from(
      new Set(
        items
          .map((item) => item.archiveReasonCode)
          .filter((code): code is ArchiveReasonCode => code !== null),
      ),
    );

    const options: Array<{ code: ReasonFilterValue; label: string }> = codes.map(
      (code) => ({ code, label: getReasonLabel(code) }),
    );

    if (items.some((item) => item.archiveReasonCode === null)) {
      options.push({ code: NO_REASON, label: "Motif non renseigné" });
    }

    return options.sort((a, b) => a.label.localeCompare(b.label, "fr"));
  }, [items]);

  const reasonStats = useMemo(() => {
    const counts = new Map<string, { code: string | null; label: string; count: number }>();

    for (const item of items) {
      const code = item.archiveReasonCode ?? null;
      const key = code ?? "__no_reason__";
      const current = counts.get(key);

      if (current) current.count += 1;
      else {
        counts.set(key, {
          code,
          label: getReasonLabel(code),
          count: 1,
        });
      }
    }

    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [items]);

  const stats = useMemo(() => {
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
    const archivedTimestamps = items
      .map((item) => getTimestamp(item.archivedAt))
      .filter((timestamp): timestamp is number => timestamp !== null && timestamp <= now);
    const uniqueArchivers = new Set(
      items.map((item) => item.archivedBy?.id).filter((id): id is string => Boolean(id)),
    );

    return {
      total: items.length,
      last7Days: archivedTimestamps.filter((timestamp) => timestamp >= sevenDaysAgo).length,
      last30Days: archivedTimestamps.filter((timestamp) => timestamp >= thirtyDaysAgo).length,
      previous30Days: archivedTimestamps.filter(
        (timestamp) => timestamp >= now - 60 * 24 * 60 * 60 * 1000 && timestamp < thirtyDaysAgo,
      ).length,
      archivers: uniqueArchivers.size,
      remainingQuantity: items.reduce(
        (total, item) => total + (getSavedArchivedQuantity(item) ?? 0),
        0,
      ),
      latestArchive: archivedTimestamps.length
        ? archivedTimestamps.reduce((latest, timestamp) => Math.max(latest, timestamp), 0)
        : null,
    };
  }, [items, now]);

  const invalidDateRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr-FR");
    const fromTimestamp = getLocalDateStart(dateFrom);
    const toTimestamp = getLocalDateEnd(dateTo);
    const periodDuration =
      periodFilter === "7d" ? 7 :
      periodFilter === "30d" ? 30 :
      periodFilter === "90d" ? 90 :
      periodFilter === "365d" ? 365 : null;
    const periodStart = periodDuration
      ? now - periodDuration * 24 * 60 * 60 * 1000
      : null;

    const result = items.filter((item) => {
      if (invalidDateRange) return false;
      if (reasonFilter === NO_REASON && item.archiveReasonCode !== null) return false;
      if (reasonFilter !== ALL && reasonFilter !== NO_REASON && item.archiveReasonCode !== reasonFilter) return false;
      if (userFilter !== ALL && item.archivedBy?.id !== userFilter) return false;
      if (categoryFilter === NO_CATEGORY && item.category?.trim()) return false;
      if (categoryFilter !== ALL && categoryFilter !== NO_CATEGORY && (item.category?.trim() ?? "") !== categoryFilter) return false;

      const archivedTimestamp = getTimestamp(item.archivedAt);
      if (periodStart !== null && (archivedTimestamp === null || archivedTimestamp < periodStart)) {
        return false;
      }
      if (fromTimestamp !== null && (archivedTimestamp === null || archivedTimestamp < fromTimestamp)) {
        return false;
      }
      if (toTimestamp !== null && (archivedTimestamp === null || archivedTimestamp > toTimestamp)) {
        return false;
      }

      if (normalizedSearch) {
        const searchableText = [
          item.title,
          item.reference,
          item.category,
          getReasonLabel(item.archiveReasonCode),
          item.archiveReasonText,
          displayName(item.archivedBy),
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("fr-FR");

        if (!searchableText.includes(normalizedSearch)) return false;
      }

      return true;
    });

    result.sort((a, b) => {
      if (sortBy === "title-asc") return a.title.localeCompare(b.title, "fr");
      if (sortBy === "title-desc") return b.title.localeCompare(a.title, "fr");

      const aDate = getTimestamp(a.archivedAt) ?? 0;
      const bDate = getTimestamp(b.archivedAt) ?? 0;
      return sortBy === "oldest" ? aDate - bDate : bDate - aDate;
    });

    return result;
  }, [
    items,
    search,
    reasonFilter,
    userFilter,
    categoryFilter,
    periodFilter,
    dateFrom,
    dateTo,
    sortBy,
    now,
    invalidDateRange,
  ]);

  const pageCount = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePageIndex = Math.min(pageIndex, pageCount - 1);
  const pageItems = filteredItems.slice(
    safePageIndex * PAGE_SIZE,
    safePageIndex * PAGE_SIZE + PAGE_SIZE,
  );

  function resetFilters() {
    setPageIndex(0);
    setSearch("");
    setReasonFilter(ALL);
    setUserFilter(ALL);
    setCategoryFilter(ALL);
    setPeriodFilter("all");
    setDateFrom("");
    setDateTo("");
    setSortBy("newest");
  }

  async function handleRestore() {
    if (!itemToRestore || getSavedArchivedQuantity(itemToRestore) === null) return;

    try {
      await restoreMutation.mutateAsync(itemToRestore.id);
      toast.success("Article restauré dans la réserve.", {
        description:
          "La quantité enregistrée avant l’archivage a été rétablie.",
      });
      setItemToRestore(null);
    } catch (error) {
      toast.error("Impossible de restaurer cet article.", {
        description: getErrorMessage(error),
      });
    }
  }

  const isInitialLoading = archivedQuery.isLoading && !archivedQuery.data;
  const hasNoArchivedItems = !archivedQuery.isLoading && !archivedQuery.isError && items.length === 0;
  const hasNoFilteredItems = !archivedQuery.isLoading && items.length > 0 && filteredItems.length === 0;

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 px-4 pb-10">
      <header className="flex flex-col justify-between gap-3 pt-7 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ArchiveRestore className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Gestion de la réserve
            </p>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Archives</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Consultez les articles retirés de la réserve, comprenez les motifs d’archivage et restaurez une référence si nécessaire.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {archivedQuery.isFetching && !isInitialLoading ? (
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 animate-pulse rounded-full bg-primary" />
              Actualisation des archives…
            </span>
          ) : (
            <span>{items.length.toLocaleString("fr-FR")} article(s) archivé(s)</span>
          )}
        </div>
      </header>

      {archivedQuery.isError && items.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border p-8 text-center">
          <p className="text-sm font-medium text-destructive">Impossible de charger les archives.</p>
          <p className="max-w-lg text-sm text-muted-foreground">{getErrorMessage(archivedQuery.error)}</p>
          <Button type="button" variant="outline" onClick={() => void archivedQuery.refetch()}>
            Réessayer
          </Button>
        </div>
      )}

      {archivedQuery.isError && items.length > 0 && (
        <div role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-muted-foreground">
          L’actualisation a échoué. Les dernières données chargées restent affichées.
          <Button type="button" variant="link" size="sm" className="ml-1 h-auto p-0" onClick={() => void archivedQuery.refetch()}>
            Réessayer
          </Button>
        </div>
      )}

      {isInitialLoading && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-xl border bg-muted/40" />
          ))}
        </div>
      )}

      {!isInitialLoading && (!archivedQuery.isError || items.length > 0) && (
        <>
          {/* Overview metrics use the complete archive dataset, not the filtered page. */}
          <section aria-label="Statistiques des archives" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Articles archivés"
              value={stats.total.toLocaleString("fr-FR")}
              helper={stats.latestArchive ? `Dernier : ${formatDate(new Date(stats.latestArchive).toISOString())}` : "Aucun archivage enregistré"}
              icon={Package}
            />
            <StatCard
              label="7 derniers jours"
              value={stats.last7Days.toLocaleString("fr-FR")}
              helper="Articles archivés récemment"
              icon={Clock3}
            />
            <StatCard
              label="30 derniers jours"
              value={stats.last30Days.toLocaleString("fr-FR")}
              helper={
                stats.previous30Days > 0
                  ? `${stats.last30Days - stats.previous30Days >= 0 ? "+" : ""}${stats.last30Days - stats.previous30Days} vs les 30 jours précédents`
                  : stats.last30Days > 0
                    ? "Nouvelle activité sur la période"
                    : "Aucun archivage récent"
              }
              icon={CalendarRange}
            />
            <StatCard
              label="Collaborateurs"
              value={stats.archivers.toLocaleString("fr-FR")}
              helper="Employés ayant archivé au moins un article"
              icon={Users}
            />
          </section>

          {/* Reason breakdown */}
          {items.length > 0 && (
            <section className="rounded-xl border bg-card p-4 sm:p-5" aria-labelledby="archive-reasons-title">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 id="archive-reasons-title" className="font-semibold">Répartition par motif</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">Vue globale de toutes les archives, indépendamment des filtres.</p>
                </div>
                <Badge variant="secondary">{reasonStats.length} motif(s)</Badge>
              </div>

              {reasonStats.length > 0 ? (
                <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
                  {reasonStats.slice(0, 8).map((reason) => {
                    const style = getReasonStyle(reason.code);
                    const percentage = stats.total > 0 ? (reason.count / stats.total) * 100 : 0;

                    return (
                      <div key={reason.code ?? "__no_reason__"} className="min-w-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className={`size-2.5 shrink-0 rounded-full ${style.bar}`} />
                            <span className="truncate font-medium">{reason.label}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-muted-foreground">
                            {reason.count} <span className="text-xs">({Math.round(percentage)} %)</span>
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Aucun motif enregistré.</p>
              )}
              {reasonStats.length > 8 && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Les 8 motifs les plus fréquents sont affichés. Utilisez le filtre Motif pour retrouver les autres.
                </p>
              )}
            </section>
          )}

          {hasNoArchivedItems ? (
            <div className="rounded-xl border border-dashed px-6 py-12 text-center">
              <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-muted">
                <ArchiveRestore className="size-5 text-muted-foreground" aria-hidden="true" />
              </span>
              <h2 className="font-semibold">Aucun article archivé</h2>
              <p className="mt-1 text-sm text-muted-foreground">Les articles archivés apparaîtront ici.</p>
            </div>
          ) : (
            <section className="space-y-4" aria-labelledby="archive-list-title">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 id="archive-list-title" className="font-semibold">Articles archivés</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Recherchez, filtrez et restaurez une référence. Les filtres s’appliquent à l’ensemble des archives.
                  </p>
                </div>
                <Badge variant="outline" className="tabular-nums">
                  {filteredItems.length.toLocaleString("fr-FR")} résultat(s)
                </Badge>
              </div>

              {/* Search + filters: each control has an explicit label. */}
              <div className="rounded-xl border bg-card p-3 sm:p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="space-y-1.5 sm:col-span-2 xl:col-span-4">
                    <label htmlFor="archive-search" className="text-xs font-medium text-muted-foreground">
                      Recherche
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <Input
                        id="archive-search"
                        value={search}
                        onChange={(event) => {
                          setSearch(event.target.value);
                          setPageIndex(0);
                        }}
                        placeholder="Rechercher par titre, référence, catégorie, motif ou collaborateur…"
                        className="pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="archive-reason-filter" className="text-xs font-medium text-muted-foreground">
                      Motif d’archivage
                    </label>
                    <Select
                      value={reasonFilter}
                      onValueChange={(value) => {
                        setReasonFilter(value ?? ALL);
                        setPageIndex(0);
                      }}
                    >
                      <SelectTrigger id="archive-reason-filter">
                        <SelectValue placeholder="Tous les motifs">
                          {(value: string | null) => {
                            if (!value || value === ALL) return "Tous les motifs";
                            if (value === NO_REASON) return "Motif non renseigné";
                            return reasons.find((reason) => reason.code === value)?.label ?? "Motif indisponible";
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL}>Tous les motifs</SelectItem>
                        {reasons.map((reason) => (
                          <SelectItem key={reason.code} value={reason.code}>{reason.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="archive-user-filter" className="text-xs font-medium text-muted-foreground">
                      Archivé par
                    </label>
                    <Select
                      value={userFilter}
                      onValueChange={(value) => {
                        setUserFilter(value ?? ALL);
                        setPageIndex(0);
                      }}
                    >
                      <SelectTrigger id="archive-user-filter">
                        <SelectValue placeholder="Tous les collaborateurs">
                          {(value: string | null) => {
                            if (!value || value === ALL) return "Tous les collaborateurs";
                            return users.find((user) => user.id === value)?.label ?? "Collaborateur indisponible";
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL}>Tous les collaborateurs</SelectItem>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>{user.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="archive-category-filter" className="text-xs font-medium text-muted-foreground">
                      Catégorie
                    </label>
                    <Select
                      value={categoryFilter}
                      onValueChange={(value) => {
                        setCategoryFilter(value ?? ALL);
                        setPageIndex(0);
                      }}
                    >
                      <SelectTrigger id="archive-category-filter">
                        <SelectValue placeholder="Toutes les catégories">
                          {(value: string | null) => {
                            if (!value || value === ALL) return "Toutes les catégories";
                            if (value === NO_CATEGORY) return "Sans catégorie";
                            return categories.find((category) => category === value) ?? "Catégorie indisponible";
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL}>Toutes les catégories</SelectItem>
                        {categories.map((category) => (
                          <SelectItem key={category} value={category}>{category}</SelectItem>
                        ))}
                        {items.some((item) => !item.category?.trim()) && (
                          <SelectItem value={NO_CATEGORY}>Sans catégorie</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="archive-period-filter" className="text-xs font-medium text-muted-foreground">
                      Période rapide
                    </label>
                    <Select
                      value={periodFilter}
                      onValueChange={(value) => {
                        setPeriodFilter((value ?? "all") as PeriodFilter);
                        setPageIndex(0);
                      }}
                    >
                      <SelectTrigger id="archive-period-filter">
                        <SelectValue placeholder="Toutes les dates">
                          {(value: string | null) => {
                            switch (value) {
                              case "7d": return "7 derniers jours";
                              case "30d": return "30 derniers jours";
                              case "90d": return "90 derniers jours";
                              case "365d": return "12 derniers mois";
                              case "all":
                              case null:
                              default: return "Toutes les dates";
                            }
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Toutes les dates</SelectItem>
                        <SelectItem value="7d">7 derniers jours</SelectItem>
                        <SelectItem value="30d">30 derniers jours</SelectItem>
                        <SelectItem value="90d">90 derniers jours</SelectItem>
                        <SelectItem value="365d">12 derniers mois</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="archive-date-from" className="text-xs font-medium text-muted-foreground">
                      Archivé à partir du
                    </label>
                    <Input
                      id="archive-date-from"
                      type="date"
                      value={dateFrom}
                      onChange={(event) => {
                        setDateFrom(event.target.value);
                        setPageIndex(0);
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="archive-date-to" className="text-xs font-medium text-muted-foreground">
                      Archivé jusqu’au
                    </label>
                    <Input
                      id="archive-date-to"
                      type="date"
                      value={dateTo}
                      onChange={(event) => {
                        setDateTo(event.target.value);
                        setPageIndex(0);
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="archive-sort" className="text-xs font-medium text-muted-foreground">
                      Trier les résultats
                    </label>
                    <Select
                      value={sortBy}
                      onValueChange={(value) => {
                        setSortBy((value ?? "newest") as SortOption);
                        setPageIndex(0);
                      }}
                    >
                      <SelectTrigger id="archive-sort">
                        <SelectValue placeholder="Plus récents">
                          {(value: string | null) => {
                            switch (value) {
                              case "oldest": return "Date : plus anciens";
                              case "title-asc": return "Titre : A à Z";
                              case "title-desc": return "Titre : Z à A";
                              case "newest":
                              case null:
                              default: return "Date : plus récents";
                            }
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="newest">Date : plus récents</SelectItem>
                        <SelectItem value="oldest">Date : plus anciens</SelectItem>
                        <SelectItem value="title-asc">Titre : A à Z</SelectItem>
                        <SelectItem value="title-desc">Titre : Z à A</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <p className="text-xs text-muted-foreground">
                    {filteredItems.length.toLocaleString("fr-FR")} résultat(s) sur {items.length.toLocaleString("fr-FR")} archive(s)
                  </p>
                  <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                    <FilterX className="mr-2 size-4" aria-hidden="true" />
                    Effacer les filtres
                  </Button>
                </div>

                {invalidDateRange && (
                  <p role="alert" className="mt-2 text-xs text-destructive">
                    La date de début doit être antérieure ou égale à la date de fin.
                  </p>
                )}
              </div>

              {hasNoFilteredItems ? (
                <div className="rounded-xl border border-dashed px-6 py-10 text-center">
                  <Search className="mx-auto mb-3 size-7 text-muted-foreground" aria-hidden="true" />
                  <h3 className="font-semibold">Aucun résultat</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Aucune archive ne correspond à la recherche et aux filtres sélectionnés.
                  </p>
                  <Button type="button" variant="outline" size="sm" className="mt-4" onClick={resetFilters}>
                    Effacer les filtres
                  </Button>
                </div>
              ) : (
                <>
                  <div className="grid gap-3 xl:grid-cols-2">
                    {pageItems.map((item) => {
                      const style = getReasonStyle(item.archiveReasonCode);
                      const reasonLabel = getReasonLabel(item.archiveReasonCode);
                      const actor = item.archivedBy;
                      const savedQuantity = getSavedArchivedQuantity(item);

                      return (
                        <Card key={item.id} className={`overflow-hidden border-l-4 ${style.border}`}>
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${style.soft}`}>
                                <Package className="size-5 text-foreground/75" aria-hidden="true" />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <h3 className="line-clamp-2 font-semibold leading-snug">{item.title}</h3>
                                    <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                                      Réf. {item.reference}
                                    </p>
                                  </div>

                                  {savedQuantity !== null && (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger
                                        render={
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="-mr-2 -mt-2 size-8 shrink-0"
                                            aria-label={`Actions pour ${item.title}`}
                                          >
                                            <MoreHorizontal className="size-4" aria-hidden="true" />
                                          </Button>
                                        }
                                      />
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                          disabled={restoreMutation.isPending}
                                          onClick={() => setItemToRestore(item)}
                                        >
                                          <ArchiveRestore className="mr-2 size-4" aria-hidden="true" />
                                          Restaurer dans la réserve
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                  <Badge className={style.badge}>{reasonLabel}</Badge>
                                  {item.category ? <Badge variant="outline">{item.category}</Badge> : null}
                                  <Badge variant="secondary" className="tabular-nums">
                                    {savedQuantity === null
                                      ? "Quantité indisponible"
                                      : `${savedQuantity.toLocaleString("fr-FR")} unité(s) conservée(s)`}
                                  </Badge>
                                </div>

                                <div className="mt-3 grid gap-x-4 gap-y-2 border-t pt-3 text-xs sm:grid-cols-2">
                                  <div className="min-w-0">
                                    <p className="text-muted-foreground">Date d’archivage</p>
                                    <p className="mt-0.5 inline-flex items-center gap-1.5 font-medium">
                                      <CalendarDays className="size-3.5 text-muted-foreground" aria-hidden="true" />
                                      {formatDate(item.archivedAt)}
                                    </p>
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-muted-foreground">Archivé par</p>
                                    <p className="mt-0.5 inline-flex min-w-0 items-center gap-1.5 font-medium">
                                      {actor ? (
                                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[9px] font-semibold">
                                          {getInitials(actor)}
                                        </span>
                                      ) : null}
                                      <span className="truncate">{displayName(actor)}</span>
                                    </p>
                                  </div>
                                </div>

                                {item.archiveReasonText ? (
                                  <div className="mt-3 rounded-md bg-muted/60 px-3 py-2">
                                    <p className="text-[11px] font-medium text-muted-foreground">Précision du motif</p>
                                    <p className="mt-0.5 whitespace-pre-wrap break-words text-sm">{item.archiveReasonText}</p>
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  {/* Client-side pagination: 20 archives per page. */}
                  <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted-foreground" aria-live="polite">
                      {filteredItems.length === 0
                        ? "Aucun résultat"
                        : `Articles ${(safePageIndex * PAGE_SIZE + 1).toLocaleString("fr-FR")} à ${Math.min((safePageIndex + 1) * PAGE_SIZE, filteredItems.length).toLocaleString("fr-FR")} sur ${filteredItems.length.toLocaleString("fr-FR")}`}
                      <span className="ml-1">· 20 par page</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPageIndex(Math.max(0, safePageIndex - 1))}
                        disabled={safePageIndex === 0}
                      >
                        Précédent
                      </Button>
                      <span className="min-w-20 text-center text-xs tabular-nums text-muted-foreground">
                        Page {safePageIndex + 1} / {pageCount}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPageIndex(Math.min(pageCount - 1, safePageIndex + 1))}
                        disabled={safePageIndex >= pageCount - 1}
                      >
                        Suivant
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </section>
          )}
        </>
      )}

      <AlertDialog
        open={Boolean(itemToRestore)}
        onOpenChange={(open) => {
          if (!open && !restoreMutation.isPending) setItemToRestore(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurer cet article ?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{itemToRestore?.title}</strong> sera replacé dans le stock actif avec {itemToRestore && getSavedArchivedQuantity(itemToRestore) !== null
                ? getSavedArchivedQuantity(itemToRestore)!.toLocaleString("fr-FR")
                : "une quantité indisponible"} exemplaire(s), soit la quantité enregistrée au moment de l’archivage. Les informations d’archivage seront supprimées et un événement de restauration sera ajouté à l’historique.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={restoreMutation.isPending}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleRestore();
              }}
              disabled={restoreMutation.isPending || !itemToRestore || getSavedArchivedQuantity(itemToRestore) === null}
            >
              {restoreMutation.isPending ? "Restauration…" : "Confirmer la restauration"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
