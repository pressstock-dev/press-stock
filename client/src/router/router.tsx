import {
  createBrowserRouter,
  redirect,
} from "react-router";

import RootLayout from "@/layouts/root-layout";
import DashboardLayout from "@/layouts/dashboard-layout";

import LoginPage from "@/pages/login/page";
import DashboardPage from "@/pages/dashboard/page";
import NotFoundPage from "@/pages/not-found-page";
import RootErrorBoundary from "@/pages/root-error-boundary";

import { guestRouteLoader } from "@/router/loaders/guest-route-loader";
import { protectedRouteLoader } from "@/router/loaders/protected-route-loader";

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
            Component: DashboardPage,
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
