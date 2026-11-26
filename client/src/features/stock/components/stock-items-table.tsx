import {
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, PackageSearch } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { PressCover } from "./press-cover";
import { StockItemActions } from "./stock-item-actions";
import type { StockItem } from "../types";

const stockTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
});

type StockItemsTableProps = {
  items: StockItem[];
  sorting: SortingState;
  onSortingChange: (updater: SortingState | ((old: SortingState) => SortingState)) => void;
  onView: (item: StockItem) => void;
  onEditQuantity: (item: StockItem) => void;
  onArchive: (item: StockItem) => void;
  onResetFilters: () => void;
};

const formatDate = (value: string) =>
  format(new Date(value), "dd MMM yyyy", { locale: fr });

const columns: ColumnDef<typeof stockTableFeatures, StockItem>[] = [
  {
    accessorKey: "title",
    header: "Article",
    sortFn: "text",
    cell: ({ row }) => {
      const item = row.original;
      return (
        <div className="flex min-w-56 items-center gap-3">
          <PressCover item={item} />
          <div className="min-w-0">
            <p className="line-clamp-2 font-medium leading-snug">{item.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{item.category}</p>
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
      <span className="whitespace-nowrap font-mono text-xs text-muted-foreground">{getValue<string>()}</span>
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
        <Badge variant={quantity === 0 ? "outline" : quantity <= 5 ? "secondary" : "default"} className="min-w-12 justify-center tabular-nums">
          {quantity}
        </Badge>
      );
    },
  },
  {
    id: "createdBy",
    accessorFn: (item) => [item.createdBy.firstName, item.createdBy.lastName].filter(Boolean).join(" "),
    header: "Ajouté par",
    sortFn: "text",
    cell: ({ row }) => {
      const employee = row.original.createdBy;
      const name = [employee.firstName, employee.lastName].filter(Boolean).join(" ");
      const initials = `${employee.firstName[0] ?? ""}${employee.lastName?.[0] ?? ""}`;
      return (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="flex size-7 items-center justify-center rounded-full bg-muted text-[10px] font-semibold uppercase">{initials}</span>
          <span className="text-sm">{name}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: "Ajouté le",
    sortFn: "text",
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap text-sm text-muted-foreground">{formatDate(getValue<string>())}</span>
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
}: StockItemsTableProps) {
  const table = useTable({
    features: stockTableFeatures,
    columns,
    data: items,
    getRowId: (item) => item.id,
    state: { sorting },
    onSortingChange,
    meta: { onView, onEditQuantity, onArchive },
  });

  const rows = table.getRowModel().rows;

  if (rows.length === 0) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
        <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted">
          <PackageSearch className="size-5 text-muted-foreground" />
        </span>
        <h3 className="font-semibold">Aucun article trouvé</h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Modifiez votre recherche ou vos filtres pour retrouver un article.
        </p>
        <Button variant="outline" size="sm" className="mt-4" onClick={onResetFilters}>
          Effacer les filtres
        </Button>
      </div>
    );
  }

  return (
    <>
      {/* Desktop/tablet table */}
      <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
        <div className="w-full overflow-x-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} className="h-11 whitespace-nowrap">
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 text-left font-medium hover:text-foreground"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <table.FlexRender header={header} />
                          {header.column.getIsSorted() === "asc" ? <ArrowUp className="size-3.5" /> : header.column.getIsSorted() === "desc" ? <ArrowDown className="size-3.5" /> : <ArrowUpDown className="size-3.5 opacity-40" />}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} className="group">
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id} className="py-3.5">
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="grid gap-3 md:hidden">
        {rows.map((row) => {
          const item = row.original;
          return (
            <article key={item.id} className="rounded-xl border bg-card p-3 shadow-sm">
              <div className="flex items-start gap-3">
                <PressCover item={item} className="w-14" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 text-sm font-semibold">{item.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{item.category}</p>
                    </div>
                    <StockItemActions item={item} onView={onView} onEditQuantity={onEditQuantity} onArchive={onArchive} />
                  </div>
                  <p className="mt-2 break-all font-mono text-[11px] text-muted-foreground">{item.reference}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    <Badge variant={item.quantity === 0 ? "outline" : item.quantity <= 5 ? "secondary" : "default"}>{item.quantity} unité(s)</Badge>
                    <span className="text-xs text-muted-foreground">Ajouté par {[item.createdBy.firstName, item.createdBy.lastName].filter(Boolean).join(" ")}</span>
                    <span className="w-full text-right text-xs text-muted-foreground">{formatDate(item.createdAt)}</span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
