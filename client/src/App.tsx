import {
  Navigate,
  Route,
  Routes,
} from "react-router";

import LoginPage from "@/pages/login/page";
import DashboardPage from "@/pages/dashboard/page";
import NotFoundPage from "@/pages/not-found-page";
import DashboardLayout from "@/layouts/dashboard-layout";

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      <Route path="/login" element={<LoginPage />} />

      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<DashboardPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
