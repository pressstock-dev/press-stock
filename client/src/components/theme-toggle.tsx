import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Activer le thème clair" : "Activer le thème sombre"}
      title={isDark ? "Thème clair" : "Thème sombre"}
      className={'w-full'}
    >
      {isDark ? (
        <span className="flex items-center gap-2">
          Activer le thème clair
          <Sun className="size-4" aria-hidden="true" />
        </span>
      ) : (
        <span className="flex items-center gap-2">
          Activer le thème sombre
          <Moon className="size-4" aria-hidden="true" />
        </span>
      )}
    </Button>
  );
}
