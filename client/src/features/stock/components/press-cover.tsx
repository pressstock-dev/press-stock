import { Newspaper } from "lucide-react";
import type { StockItem } from "../types";

type PressCoverProps = {
  item: Pick<StockItem, "title" | "category" | "coverUrl" | "coverTone">;
  className?: string;
};

export function PressCover({ item, className = "" }: PressCoverProps) {
  if (item.coverUrl) {
    return (
      <img
        src={item.coverUrl}
        alt={`Couverture de ${item.title}`}
        loading="lazy"
        className={`aspect-[3/4] w-12 shrink-0 rounded-md border object-cover shadow-sm ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={`Visuel indisponible pour ${item.title}`}
      className={`relative flex aspect-[3/4] w-12 shrink-0 flex-col justify-between overflow-hidden rounded-md border border-black/10 p-1.5 text-white shadow-sm ${className}`}
      style={{ background: `linear-gradient(155deg, ${item.coverTone}, #17212b)` }}
    >
      <span className="text-[7px] font-bold uppercase tracking-[0.14em] text-white/80">
        {item.category}
      </span>
      <span className="line-clamp-3 text-[9px] font-extrabold leading-tight">
        {item.title}
      </span>
      <div className="flex items-center justify-between text-white/70">
        <Newspaper className="size-3" aria-hidden="true" />
        <span className="text-[6px] font-semibold tracking-widest">PRESSE</span>
      </div>
    </div>
  );
}
