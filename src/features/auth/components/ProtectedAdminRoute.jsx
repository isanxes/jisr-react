import { Navigate } from "react-router";

import { getStoredUser } from "../utils/authStorage";
import { userHasRole } from "../utils/roleUtils";

const LOGIN_PATH = "/auth";

export default function ProtectedAdminRoute({ children }) {
  const token = localStorage.getItem("jisr_token");
  const user = getStoredUser();

  if (!token || !user) {
    return <Navigate to={LOGIN_PATH} replace />;
  }

  if (!userHasRole(user, "admin")) {
    return <Navigate to="/supervisor" replace />;
  }

  return children;
}