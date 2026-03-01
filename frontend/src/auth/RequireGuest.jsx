import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./useAuth";

export default function RequireGuest({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (user) {
    // Redirect to appropriate dashboard based on role
    const role = user?.role || localStorage.getItem("userRole");
    if (role === "customer") {
      return <Navigate to="/customer/dashboard" replace />;
    } else if (role === "support") {
      return <Navigate to="/support/dashboard" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
