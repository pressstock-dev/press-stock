import StockPage from "@/features/stock/stock-page";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <StockPage/>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          "Références en réserve",
          "Exemplaires en stock",
          "Ajouts récents",
          "Articles archivés",
        ].map((label) => (
          <div key={label} className="rounded-xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-3 text-3xl font-semibold">—</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Activité récente</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Les derniers mouvements de la réserve apparaîtront ici.
        </p>
      </section>
    </div>
  );
}
