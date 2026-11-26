import { Outlet } from "react-router";
import { LogOut } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/contexts/auth/use-auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

export default function DashboardLayout() {
  const { user, requestLogout, isLoggingOut } = useAuth();

  return (
    <SidebarProvider>
      <AppSidebar/>
      <SidebarInset  className="typeset typeset-docs">
        <header className="flex h-14 items-center gap-3 border-b px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-5" />
          <span className="font-semibold">PressStock</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {user?.firstName}{user?.lastName ? ` ${user.lastName}` : ""}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void requestLogout()}
              disabled={isLoggingOut}
            >
              <LogOut className="mr-2 size-4" />
              <span className="hidden md:inline-block">
                {isLoggingOut ? "Déconnexion…" : "Déconnexion"}
              </span>
            </Button>
            <ThemeToggle />
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
