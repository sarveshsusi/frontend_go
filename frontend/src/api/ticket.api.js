import api from "./axios";

/* =====================
   CUSTOMER
===================== */

// Create ticket using PO
export const createTicket = (data) =>
  api.post("/customer/tickets", data);
// data = { po_number, title, description }

export const getCustomerTickets = () =>
  api.get("/customer/tickets");

export const getTicketById = (ticketId) =>
  api.get(`/customer/tickets/${ticketId}`);

export const submitFeedback = (ticketId, rating, comment) =>
  api.post(`/customer/tickets/${ticketId}/feedback`, {
    rating,
    comment,
  });

/* =====================
   ADMIN
===================== */

export const getAdminTickets = () =>
  api.get("/admin/tickets");

export const adminCreateTicket = (data) =>
  api.post("/admin/tickets", data);

export const assignTicket = (ticketId, data) =>
  api.post(`/admin/tickets/${ticketId}/assign`, data);

export const adminCloseTicket = (ticketId, adminComment) =>
  api.post(`/admin/tickets/${ticketId}/close`, { admin_comment: adminComment });

/* =====================
   SUPPORT
===================== */

export const getSupportTickets = () =>
  api.get("/support/tickets");

export const startTicket = (ticketId) =>
  api.post(`/support/tickets/${ticketId}/start`);

export const closeTicket = (ticketId, data) =>
  api.post(`/support/tickets/${ticketId}/close`, data);
// data = { proof_url: string, support_comment: string }
