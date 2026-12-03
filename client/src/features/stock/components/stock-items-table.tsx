import {
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  PackageSearch,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { PressCover } from "./press-cover";
import { StockItemActions } from "./stock-item-actions";
import type { StockItem } from "../types";

const PAGE_SIZE = 20;

const stockTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

type StockItemsTableProps = {
  items: StockItem[];
  sorting: SortingState;
  onSortingChange: (
    updater: SortingState | ((old: SortingState) => SortingState),
  ) => void;
  onView: (item: StockItem) => void;
  onEditQuantity: (item: StockItem) => void;
  onArchive: (item: StockItem) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
};

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date invalide";
  return format(date, "dd MMM yyyy", { locale: fr });
};

const columns: ColumnDef<typeof stockTableFeatures, StockItem>[] = [
  {
    accessorKey: "title",
    header: "Article",
    sortFn: "text",
    cell: ({ row }) => {
      const item = row.original;
      return (
        <div className="flex min-w-56 items-center gap-2.5">
          <PressCover item={item} />
          <div className="min-w-0">
            <p className="line-clamp-2 font-medium leading-snug">{item.title}</p>
            {item.category && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {item.category}
              </p>
            )}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "reference",
    header: "Référence",
    sortFn: "alphanumeric",
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap font-mono text-xs text-muted-foreground">
        {getValue<string>()}
      </span>
    ),
  },
  {
    accessorKey: "quantity",
    header: "Quantité",
    sortFn: (rowA, rowB, columnId) =>
      Number(rowA.getValue(columnId)) - Number(rowB.getValue(columnId)),
    cell: ({ getValue }) => {
      const quantity = getValue<number>();
      return (
        <Badge
          variant={
            quantity === 0 ? "outline" : quantity <= 5 ? "secondary" : "default"
          }
          className="min-w-12 justify-center tabular-nums"
        >
          {quantity}
        </Badge>
      );
    },
  },
  {
    id: "createdBy",
    accessorFn: (item) =>
      [item.createdBy.firstName, item.createdBy.lastName]
        .filter(Boolean)
        .join(" "),
    header: "Ajouté par",
    sortFn: "text",
    cell: ({ row }) => {
      const employee = row.original.createdBy;
      const name = [employee.firstName, employee.lastName]
        .filter(Boolean)
        .join(" ");
      const initials =
        `${employee.firstName?.[0] ?? ""}${employee.lastName?.[0] ?? ""}`.toUpperCase() ||
        "?";

      return (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold uppercase"
            aria-hidden="true"
          >
            {initials}
          </span>
          <span className="text-sm">{name || "Utilisateur"}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: "Ajouté le",
    sortFn: "text",
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap text-sm text-muted-foreground">
        {formatDate(getValue<string>())}
      </span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    enableSorting: false,
    cell: ({ row, table }) => {
      const item = row.original;
      const meta = table.options.meta as {
        onView: (item: StockItem) => void;
        onEditQuantity: (item: StockItem) => void;
        onArchive: (item: StockItem) => void;
      };

      return (
        <div className="flex justify-end">
          <StockItemActions
            item={item}
            onView={meta.onView}
            onEditQuantity={meta.onEditQuantity}
            onArchive={meta.onArchive}
          />
        </div>
      );
    },
  },
];

export function StockItemsTable({
  items,
  sorting,
  onSortingChange,
  onView,
  onEditQuantity,
  onArchive,
  onResetFilters,
  hasActiveFilters,
}: StockItemsTableProps) {
  const table = useTable({
    features: stockTableFeatures,
    columns,
    data: items,
    getRowId: (item) => item.id,
    state: { sorting },
    onSortingChange,
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: PAGE_SIZE,
      },
    },
    // Reset to page 1 when the filtered/sorted row model or stock data changes.
    autoResetPageIndex: true,
    meta: { onView, onEditQuantity, onArchive },
  });

  const rows = table.getRowModel().rows;
  const totalRows = table.getRowCount();
  const { pageIndex, pageSize } = table.state.pagination;
  const pageCount = table.getPageCount();
  const firstVisibleRow = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const lastVisibleRow = Math.min((pageIndex + 1) * pageSize, totalRows);

  if (rows.length === 0) {
    return (
      <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center">
        <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
          <PackageSearch
            className="size-5 text-muted-foreground"
            aria-hidden="true"
          />
        </span>
        <h2 className="font-semibold">
          {hasActiveFilters ? "Aucun article trouvé" : "Le stock est vide"}
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {hasActiveFilters
            ? "Aucun article ne correspond à votre recherche ou à vos filtres."
            : "Les articles ajoutés apparaîtront ici."}
        </p>
        {hasActiveFilters && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={onResetFilters}
          >
            Effacer les filtres
          </Button>
        )}
      </div>
    );
  }

  return (
    <section aria-label="Articles en stock" className="space-y-2.5">
      {/* Desktop and tablet table */}
      <div className="hidden overflow-hidden rounded-xl border bg-card lg:block">
        <div className="w-full overflow-x-auto">
          <Table className="min-w-[900px] w-full">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="bg-muted/40 hover:bg-muted/40"
                >
                  {headerGroup.headers.map((header) => {
                    const sortState = header.column.getIsSorted();
                    const headerLabel =
                      typeof header.column.columnDef.header === "string"
                        ? header.column.columnDef.header
                        : header.column.id;

                    return (
                      <TableHead
                        key={header.id}
                        className="h-10 whitespace-nowrap px-3 text-xs font-semibold"
                        aria-sort={
                          sortState === "asc"
                            ? "ascending"
                            : sortState === "desc"
                              ? "descending"
                              : "none"
                        }
                      >
                        {header.isPlaceholder ? null : header.column.getCanSort() ? (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 text-left font-semibold hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            onClick={header.column.getToggleSortingHandler()}
                            aria-label={`Trier par ${headerLabel}`}
                          >
                            <table.FlexRender header={header} />
                            {sortState === "asc" ? (
                              <ArrowUp className="size-3.5" aria-hidden="true" />
                            ) : sortState === "desc" ? (
                              <ArrowDown className="size-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowUpDown
                                className="size-3.5 opacity-40"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} className="group">
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={
                        cell.column.id === "actions"
                          ? "w-14 px-3 py-2.5"
                          : "px-3 py-2.5"
                      }
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile cards use the same paginated row model. */}
      <div className="grid gap-2.5 lg:hidden">
        {rows.map((row) => {
          const item = row.original;
          const createdBy = [item.createdBy.firstName, item.createdBy.lastName]
            .filter(Boolean)
            .join(" ");

          return (
            <article
              key={item.id}
              className="rounded-xl border bg-card p-3 shadow-sm max-w-full"
            >
              <div className="flex items-start gap-3">
                <PressCover item={item} className="w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="relative flex items-start justify-between gap-2">
                    <div className="min-w-0 max-w-48 sm:max-w-full">
                      <h3 className="line-clamp-2 text-sm font-semibold leading-snug truncate">
                        {item.title}
                      </h3>
                      {item.category && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {item.category}
                        </p>
                      )}
                    </div>
                    <div className="absolute top-0 right-0">
                      <StockItemActions
                        item={item}
                        onView={onView}
                        onEditQuantity={onEditQuantity}
                        onArchive={onArchive}
                      />
                    </div>
                  </div>

                  <p className="mt-2 break-all font-mono text-[11px] text-muted-foreground">
                    Réf. {item.reference}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between gap-x-3 gap-y-1.5 border-t pt-2.5">
                    <Badge
                      variant={
                        item.quantity === 0
                          ? "outline"
                          : item.quantity <= 5
                            ? "secondary"
                            : "default"
                      }
                      className="tabular-nums"
                    >
                      {item.quantity} {item.quantity <= 1 ? 'unité' : 'unités'}
                    </Badge>
                    <span className="flex flex-col items-end">
                      <span className="text-xs text-muted-foreground">
                        {createdBy ? `Ajouté par ${createdBy}` : "Ajouté par —"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(item.createdAt)}
                      </span>

                    </span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Shared pagination controls for desktop and mobile. */}
      <footer className="flex flex-col gap-2 rounded-xl border bg-card px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          Affichage {firstVisibleRow}–{lastVisibleRow} sur {totalRows} article(s)
          <span className="mx-1.5">·</span>
          {PAGE_SIZE} articles par page
        </p>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            Page {pageIndex + 1} sur {pageCount}
          </span>
          <nav
            aria-label="Pagination des articles du stock"
            className="flex items-center gap-1"
          >
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => table.firstPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Première page"
            >
              <ChevronsLeft className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Page précédente"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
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
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => table.lastPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Dernière page"
            >
              <ChevronsRight className="size-4" aria-hidden="true" />
            </Button>
          </nav>
        </div>
      </footer>
    </section>
  );
}
