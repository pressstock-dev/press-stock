import { LoginForm } from "@/components/login/login-form";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LoginPage() {
  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background p-4 sm:p-6">
      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border bg-card shadow-sm md:min-h-[580px] md:grid-cols-2">
        <section className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground md:flex">
          <div className="text-lg font-semibold tracking-tight">PressStock</div>
          <div className="space-y-4">
            <p className="text-sm font-medium opacity-80">Gestion de la presse en réserve</p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight">
              Votre presse en réserve, enfin maîtrisée.
            </h1>
            <p className="max-w-sm text-sm leading-relaxed opacity-80">
              Suivez les références, les quantités et gardez une trace claire et documentée de chaque opération.
            </p>
          </div>
          <p className="text-xs opacity-60">PressStock</p>
        </section>

        <LoginForm />
      </div>
    </main>
  );
}
