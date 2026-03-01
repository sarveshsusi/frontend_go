import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./auth/useAuth";
import RequireAuth from "./auth/RequireAuth";
import RequireGuest from "./auth/RequireGuest";
import RequireCustomer from "./auth/RequireCustomer";
import RequireSupport from "./auth/RequireSupport";

import LoginPage from "./pages/Login-page";
import VerifyOTP from "./pages/VerifyOTP";
import ResetPassword from "./pages/ResetPassword";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";

import Dashboard from "./pages/Dashboard";
import AdminUsers from "./pages/AdminUsers";
import AppLayout from "./layout/AppLayout";
import RequireAdmin from "./auth/RequireAdmin";

// ✅ ADMIN (NEW FLOW)
import AdminSolutions from "./pages/AdminSolutions";
import AdminCustomerSolutions from "./pages/AdminCustomerSolutions";
import AdminTickets from "./pages/AdminTicketAssignment";
import AdminTicketDetails from "./pages/AdminTicketDetails";
import AdminCreateTicket from "./pages/AdminCreateTicket";
import AdminCompanies from "./pages/AdminCompanies";
import AdminReports from "./pages/AdminReports";
import AdminAMCContracts from "./pages/AdminAMCContracts";
import AdminWarrantyContracts from "./pages/AdminWarrantyContracts";
import AdminAMCScheduler from "./pages/AdminAMCScheduler";

// ✅ SUPPORT
import SupportTickets from "./pages/SupportTickets";
import SupportDashboard from "./pages/SupportDashboard";
import SupportReports from "./pages/SupportReports";
import EngineerAMCDashboard from "./pages/EngineerAMCDashboard";

// ✅ CUSTOMER
import CustomerTickets from "./pages/CustomerTickets";
import CustomerSolutions from "./pages/CustomerSolutions";
import CustomerDashboard from "./pages/CustomerDashboard";

// ✅ SHARED
import CreateTicket from "./pages/CreateTicket";
import TicketDetail from "./pages/TicketDetail";

function App() {
  const { loading } = useAuth();
  if (loading) return null;

  return (
    <Routes>
      {/* =====================
          PUBLIC / GUEST
      ====================== */}
      <Route
        path="/login"
        element={
          <RequireGuest>
            <LoginPage />
          </RequireGuest>
        }
      />

      <Route
        path="/verify-otp"
        element={
          <RequireGuest>
            <VerifyOTP />
          </RequireGuest>
        }
      />

      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* =====================
          PROTECTED (AUTH)
      ====================== */}
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          {/* DASHBOARD */}
          <Route path="/dashboard" element={<Dashboard />} />

          {/* =====================
              ADMIN (ROLE-PROTECTED)
          ====================== */}
          <Route element={<RequireAdmin children={<Outlet />} />}>
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/solutions" element={<AdminSolutions />} />
            <Route
              path="/admin/customer-solutions"
              element={<AdminCustomerSolutions />}
            />
            <Route path="/admin/companies" element={<AdminCompanies />} />
            <Route path="/admin/tickets" element={<AdminTickets />} />
            <Route path="/admin/tickets/:id" element={<AdminTicketDetails />} />
            <Route path="/admin/tickets/details" element={<AdminTicketDetails />} />
            <Route path="/admin/tickets/new" element={<AdminCreateTicket />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/admin/contracts/amc" element={<AdminAMCContracts />} />
            <Route path="/admin/contracts/warranty" element={<AdminWarrantyContracts />} />
            <Route path="/admin/amc-scheduler" element={<AdminAMCScheduler />} />
          </Route>

          {/* =====================
              SUPPORT (ROLE-PROTECTED)
          ====================== */}
          <Route element={<RequireSupport children={<Outlet />} />}>
            <Route path="/support/dashboard" element={<SupportDashboard />} />
            <Route path="/support/tickets" element={<SupportTickets />} />
            <Route path="/support/reports" element={<SupportReports />} />
            <Route path="/support/amc-dashboard" element={<EngineerAMCDashboard />} />
          </Route>

          {/* =====================
              CUSTOMER (ROLE-PROTECTED)
          ====================== */}
          <Route element={<RequireCustomer children={<Outlet />} />}>
            <Route path="/customer/dashboard" element={<CustomerDashboard />} />
            <Route path="/customer/solutions" element={<CustomerSolutions />} />
            <Route path="/customer/tickets" element={<CustomerTickets />} />
          </Route>

          {/* =====================
              TICKETS (SHARED)
          ====================== */}
          <Route path="/tickets/new" element={<CreateTicket />} />
          <Route path="/tickets/:id" element={<TicketDetail />} />
        </Route>
      </Route>

      {/* =====================
          FALLBACK
      ====================== */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
