import { Outlet } from "react-router";

import { useAuth } from "@/contexts/auth/use-auth";
import AppLoadingScreen from "@/components/app-loading-screen";

export default function AuthLayout() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return <AppLoadingScreen />;
  }

  return <Outlet />;
}
