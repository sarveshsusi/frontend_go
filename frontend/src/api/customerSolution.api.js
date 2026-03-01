import api from "./axios";

/* =====================
   CUSTOMER
===================== */

// Get solutions (POs) for logged-in customer
export const getMySolutions = () =>
  api.get("/customer/solutions");

/* =====================
   ADMIN
===================== */

// Get solutions for a customer
export const getCustomerSolutions = (customerId) =>
  api.get(`/admin/customers/${customerId}/solutions`);

// Assign solution to customer (PO / AMC / Warranty)
export const assignSolution = (data) =>
  api.post("/admin/customer-solutions", data);
