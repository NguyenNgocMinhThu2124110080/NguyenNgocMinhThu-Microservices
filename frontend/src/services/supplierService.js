import { productApi } from "./api";

export const supplierService = {
  getAll: async (params) => {
    const response = await productApi.get("/suppliers", { params });
    return response.data;
  },
  getById: async (id) => {
    const response = await productApi.get(`/suppliers/${id}`);
    return response.data;
  },
  create: async (data) => {
    const response = await productApi.post("/suppliers", data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await productApi.put(`/suppliers/${id}`, data);
    return response.data;
  },
  toggleActive: async (id) => {
    const response = await productApi.patch(`/suppliers/${id}/toggle-active`);
    return response.data;
  },
  delete: async (id) => {
    const response = await productApi.delete(`/suppliers/${id}`);
    return response.data;
  },
};
