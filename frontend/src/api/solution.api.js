import api from "./axios";

/* =====================
   ADMIN
===================== */

// Create solution
export const createSolution = (data) =>
  api.post("/admin/solutions", data);

// Get all solutions
export const getAllSolutions = () =>
  api.get("/admin/solutions");

// Edit solution
export const editSolution = (id, data) =>
  api.put(`/admin/solutions/${id}`, data);

// Delete solution
export const deleteSolution = (id) =>
  api.delete(`/admin/solutions/${id}`);

// Assign solution to customer (PO / AMC / Warranty)
export const assignSolutionToCustomer = (data) =>
  api.post("/admin/customer-solutions", data);

// Get customer solutions (admin view)
export const getCustomerSolutionsAdmin = (customerId) =>
  api.get(`/admin/customers/${customerId}/solutions`);

/* =====================
   CUSTOMER
===================== */

// Get my solutions (PO list)
export const getMySolutions = () =>
  api.get("/customer/solutions");
