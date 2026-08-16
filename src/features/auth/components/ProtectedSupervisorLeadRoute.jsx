import { Navigate } from "react-router";

import { getStoredUser } from "../utils/authStorage";

function getUserRoleNames(user) {
  if (!Array.isArray(user?.roles)) {
    return [];
  }

  return user.roles
    .map((role) => {
      if (typeof role === "string") {
        return role;
      }

      return role?.name;
    })
    .filter(Boolean);
}

export default function ProtectedSupervisorLeadRoute({ children }) {
  const user = getStoredUser();
  const roles = getUserRoleNames(user);

  if (!roles.includes("supervisor_lead")) {
    return <Navigate to="/supervisor" replace />;
  }

  return children;
}