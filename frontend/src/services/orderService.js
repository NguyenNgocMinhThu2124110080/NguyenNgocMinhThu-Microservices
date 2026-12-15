import { orderApi } from "./api";

export const orderService = {
  create: async (data) => {
    const response = await orderApi.post("/orders", data);
    return response.data;
  },

  getAll: async (params) => {
    const response = await orderApi.get("/orders", { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await orderApi.get(`/orders/${id}`);
    return response.data;
  },

  update: async (id, data) => {
    const response = await orderApi.put(`/orders/${id}`, data);
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await orderApi.patch(`/orders/${id}/status`, { status });
    return response.data;
  },

  cancel: async (id, reason = "") => {
    const response = await orderApi.post(`/orders/${id}/cancel`, reason ? { reason } : {});
    return response.data;
  },

  delete: async (id) => {
    const response = await orderApi.delete(`/orders/${id}`);
    return response.data;
  },
};
