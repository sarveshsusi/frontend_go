import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./useAuth";

export default function RequireCustomer() {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Only allow customer role
  if (user.role !== "customer") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
