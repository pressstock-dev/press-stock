import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <p className="text-sm font-medium text-muted-foreground">Erreur 404</p>
      <h1 className="text-3xl font-semibold tracking-tight">Page introuvable</h1>
      <p className="text-sm text-muted-foreground">
        La page demandée n'existe pas.
      </p>
      <Link to="/dashboard">Retour au tableau de bord</Link>
    </main>
  );
}
