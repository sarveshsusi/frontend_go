import api from "./axios";

export const getUsers = (page = 1) =>
  api.get(`/admin/users?page=${page}`);

export const createUser = (data) =>
  api.post("/admin/users", data);

export const editUser = (id, data) =>
  api.put(`/admin/users/${id}`, data);

export const deleteUser = (id) =>
  api.delete(`/admin/users/${id}`);

export const getSupportEngineers = () =>
  api.get("/admin/support-engineers");
