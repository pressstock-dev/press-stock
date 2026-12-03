import { Outlet } from "react-router";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/contexts/auth/use-auth";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

export default function DashboardLayout() {
  const { user} = useAuth();

  return (
    <SidebarProvider>
      <AppSidebar/>
      <SidebarInset>
        <header className="flex h-14 items-center gap-3 border-b px-4">
          <SidebarTrigger />
          <span>Bonjour, <span className="capitalize font-bold">{user?.firstName}</span></span>
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-6 typeset typeset-docs dark:bg-background bg-accent/30">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
