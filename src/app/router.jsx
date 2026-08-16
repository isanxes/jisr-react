import { Navigate, Route, Routes } from "react-router";

import LandingPage from "@/features/landing/pages/LandingPage";
import AuthPage from "@/features/auth/pages/AuthPage";
import SupervisorDashboardPage from "@/features/supervisor/pages/SupervisorDashboardPage";

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route path="/auth" element={<AuthPage />} />

      <Route path="/login" element={<Navigate to="/auth" replace />} />

      <Route
        path="/supervisor"
        element={<SupervisorDashboardPage />}
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}