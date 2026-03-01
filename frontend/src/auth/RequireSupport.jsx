import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./useAuth";

export default function RequireSupport() {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Only allow support role
  if (user.role !== "support") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
