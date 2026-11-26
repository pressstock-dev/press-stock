import { isRouteErrorResponse, useRouteError } from "react-router";
import { ApiError } from "@anasnejmi/press-stock-contracts";

import { Button, buttonVariants } from "@/components/ui/button";

export default function RootErrorBoundary() {
  const error = useRouteError();

  let title = "Une erreur est survenue";
  let description = "Impossible de charger cette page.";

  if (error instanceof ApiError) {
    title = "Erreur de connexion";
    description = error.message;
  } else if (isRouteErrorResponse(error)) {
    title = `Erreur ${error.status}`;
    description = error.statusText || "La page demandée n'a pas pu être chargée.";
  } else if (error instanceof Error) {
    description = error.message;
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      <div className="flex gap-2">
        <Button onClick={() => window.location.reload()}>
          Réessayer
        </Button>
        <a
          href="/login"
          className={buttonVariants({ variant: "outline"})}
        >
          Aller à la page de connexion
        </a>
      </div>
    </main>
  );
}
