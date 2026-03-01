import api from "./axios";

export const getAdminDashboard = () =>
  api.get("/admin/dashboard");

export const getCustomerDashboard = () =>
  api.get("/customer/dashboard");

export const getCustomerDashboardCheckpoints = () =>
  api.get("/customer/dashboard/checkpoints");
