import api from "./axios";

// Get all AMC contracts
export const getAMCContracts = () => api.get("/admin/contracts/amc");

// Get all Warranty contracts
export const getWarrantyContracts = () => api.get("/admin/contracts/warranty");

// Manually trigger expiry check
export const triggerExpiryCheck = () => api.post("/admin/contracts/check-expiry");
