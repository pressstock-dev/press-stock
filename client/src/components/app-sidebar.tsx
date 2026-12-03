import * as React from "react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { ArchiveIcon, LibraryBigIcon, LogOut, TimelineIcon, UserIcon, WarehouseIcon } from "lucide-react"
import { Button } from "./ui/button"
import { useAuth } from "@/contexts/auth/auth-context"
import { ThemeToggle } from "./theme-toggle"
import { useLocation } from "react-router"

// This is sample data.
const data = {
  navMain: [
    {
      title: "Gestion de stock",
      url: "",
      items: [
        {
          title: "La réserve",
          url: "/dashboard",
          icon : WarehouseIcon,
        },
        {
          title: "Articles Archivés",
          url: "/dashboard/archive",
          icon : ArchiveIcon
        },
        {
          title: "Historique des actions",
          url: "/dashboard/history",
          icon : TimelineIcon
        },
      ],
    },
  ],
}
export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, requestLogout, isLoggingOut } = useAuth();
  const location = useLocation();
  return (
    <Sidebar {...props}>
      <SidebarHeader>
        <div className="flex flex-col p-4">
          <span className="font-bold text-xl flex items-center gap-2"><LibraryBigIcon className="text-primary bg-accent rounded-lg size-8 p-1"/> PressStock</span>
          <span className="text-muted-foreground mt-2 text-sm">Outil de gestion de la presse en réserve</span>
          <div className="flex items-center gap-2 mt-2 ">
            <span className="text-muted-foreground bg-accent w-fit px-2 py-1 rounded-lg text-end font-geist-mono text-xs"> v0.1.3</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {data.navMain.map((item) => (
          <SidebarGroup key={item.title}>
            <SidebarGroupLabel>{item.title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {item.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={location.pathname === item.url}
                      render={<a href={item.url} />}
                    >
                      <item.icon/>
                      {item.title}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
        <div className="mt-auto p-6 flex flex-col items-end gap-2">
          <div className="text-primary flex items-center justify-end gap-2 px-2 py-1">
            <UserIcon className="size-6 p-1 bg-accent rounded-full"/>
            <span className="capitalize font-semibold">{user?.firstName}</span>
          </div>
          <ThemeToggle />
          <Button
            variant="destructive"
            onClick={() => void requestLogout()}
            disabled={isLoggingOut}
            className={'w-full'}
          >
            <LogOut className="mr-2 size-4" />
              {isLoggingOut ? "Déconnexion…" : "Déconnexion"}
          </Button>
        </div>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
