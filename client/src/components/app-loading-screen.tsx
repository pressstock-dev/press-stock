import { LoaderCircle } from "lucide-react";

export default function AppLoadingScreen() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        <span>Chargement de PressStock…</span>
      </div>
    </main>
  );
}
