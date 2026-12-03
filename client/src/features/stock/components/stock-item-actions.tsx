import { Archive, Eye, MoreHorizontal, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { StockItem } from "../types";

type StockItemActionsProps = {
  item: StockItem;
  onView: (item: StockItem) => void;
  onEditQuantity: (item: StockItem) => void;
  onArchive: (item: StockItem) => void;
};

export function StockItemActions({
  item,
  onView,
  onEditQuantity,
  onArchive,
}: StockItemActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Actions pour ${item.title}`}
            className="size-9"
          />
        }
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => onView(item)}>
          <Eye className="mr-2 size-4" />
          Voir la fiche
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEditQuantity(item)}>
          <Pencil className="mr-2 size-4" />
          Modifier les données
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onArchive(item)}
        >
          <Archive className="mr-2 size-4" />
          Archiver l'article
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
