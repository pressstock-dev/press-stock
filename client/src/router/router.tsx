import {
  createBrowserRouter,
  redirect,
} from "react-router";

import RootLayout from "@/layouts/root-layout";
import DashboardLayout from "@/layouts/dashboard-layout";

import LoginPage from "@/pages/login/page";
import NotFoundPage from "@/pages/not-found-page";
import RootErrorBoundary from "@/pages/root-error-boundary";

import { guestRouteLoader } from "@/router/loaders/guest-route-loader";
import { protectedRouteLoader } from "@/router/loaders/protected-route-loader";
import StockPage from "@/pages/dashboard/stock-page";
import ArchivePage from "@/pages/dashboard/archive-page";
import HistoryPage from "@/pages/dashboard/history-page";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    ErrorBoundary: RootErrorBoundary,
    children: [
      {
        index: true,
        loader: () => redirect("/login"),
      },
      {
        path: "login",
        loader: guestRouteLoader,
        Component: LoginPage,
      },
      {
        path: "dashboard",
        loader: protectedRouteLoader,
        Component: DashboardLayout,
        children: [
          {
            index: true,
            Component: StockPage,
          },
          {
            path: "archive",
            Component: ArchivePage,
          },
          {
            path: "history",
            Component: HistoryPage,
          },
        ],
      },
      {
        path: "*",
        Component: NotFoundPage,
      },
    ],
  },
]);
