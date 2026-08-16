import { Navigate, Outlet } from "react-router";

import {
  getAuthToken,
  getStoredUser,
} from "../features/auth/utils/authStorage";

export default function ProtectedSupervisorRoute() {
  const token = getAuthToken();
  const user = getStoredUser();

  const roles = user?.roles?.map((role) => role.name) || [];

  const isSupervisor = roles.includes("supervisor");

  if (!token || !user || !isSupervisor) {
    return <Navigate to="/auth" replace />;
  }

  return <Outlet />;
}