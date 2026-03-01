import api from "./axios";

/* =====================
   ADMIN – COMPANY
===================== */

// Create company
export const createCompany = (data) =>
  api.post("/admin/companies", data);

// List companies
export const getCompanies = () =>
  api.get("/admin/companies");

// Edit company
export const editCompany = (id, data) =>
  api.put(`/admin/companies/${id}`, data);

// Delete company
export const deleteCompany = (id) =>
  api.delete(`/admin/companies/${id}`);
