
import { useState } from "react";
import { Newspaper } from "lucide-react";

import type { StockItem } from "../types";

type PressCoverProps = {
  item: Pick<StockItem, "title" | "category" | "coverUrl" | "coverTone">;
  className?: string;
};

function isSafeHexColor(
  value: string | null | undefined,
): value is string {
  return Boolean(
    value && /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(value),
  );
}

export function PressCover({
  item,
  className = "",
}: PressCoverProps) {
  // Remember the URL that failed instead of using a boolean.
  // A new URL automatically gets another chance to load.
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const categoryLabel = item.category?.trim() || "PRESSE";

  const coverTone = isSafeHexColor(item.coverTone)
    ? item.coverTone
    : "#64748b";

  const hasValidImage =
    Boolean(item.coverUrl) && failedImageUrl !== item.coverUrl;

  if (hasValidImage && item.coverUrl) {
    return (
      <img
        src={item.coverUrl}
        alt={`Couverture de ${item.title}`}
        loading="lazy"
        onError={() => setFailedImageUrl(item.coverUrl)}
        className={`aspect-[3/4] w-12 shrink-0 rounded-md border object-cover shadow-sm ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={`Visuel de remplacement pour ${item.title}`}
      className={`relative flex aspect-[3/4] w-12 shrink-0 flex-col justify-between overflow-hidden rounded-md border border-black/10 p-1.5 text-white shadow-sm ${className}`}
      style={{
        background: `linear-gradient(155deg, ${coverTone}, #17212b)`,
      }}
    >
      <span className="line-clamp-2 text-[7px] font-bold uppercase tracking-[0.1em] text-white/80">
        {categoryLabel}
      </span>

      <span className="line-clamp-3 break-words text-[9px] font-extrabold leading-tight">
        {item.title}
      </span>

      <div className="flex items-center justify-between text-white/70">
        <Newspaper className="size-3" aria-hidden="true" />
        <span className="text-[6px] font-semibold tracking-widest">
          PRESSE
        </span>
      </div>
    </div>
  );
}
