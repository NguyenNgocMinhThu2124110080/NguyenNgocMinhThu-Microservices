import { customerApi } from "./api";

export const customerService = {
  getAll: async (search) => {
    const params = search ? { search } : undefined;
    const response = await customerApi.get("/customers", { params });
    return response.data;
  },
  getById: async (id) => {
    const response = await customerApi.get(`/customers/${id}`);
    return response.data;
  },
  getByPhone: async (phone) => {
    const response = await customerApi.get(`/customers/phone/${encodeURIComponent(phone)}`);
    return response.data;
  },
  registerOrLogin: async (data) => {
    const response = await customerApi.post("/customers/register-or-login", data);
    return response.data;
  },
  create: async (data) => {
    const response = await customerApi.post("/customers", data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await customerApi.put(`/customers/${id}`, data);
    return response.data;
  },
  delete: async (id) => {
    const response = await customerApi.delete(`/customers/${id}`);
    return response.data;
  },
  getPointRules: async () => {
    const response = await customerApi.get("/customers/point-rules");
    return response.data;
  },
  updatePointRules: async (data) => {
    const response = await customerApi.put("/customers/point-rules", data);
    return response.data;
  },
  getTransactions: async (customerId) => {
    const params = customerId ? { customerId } : undefined;
    const response = await customerApi.get("/customers/transactions", { params });
    return response.data;
  },
  adjustPoints: async (data) => {
    const response = await customerApi.post("/customers/points/adjust", data);
    return response.data;
  },
  previewRedeem: async (data) => {
    const response = await customerApi.post("/customers/points/preview-redeem", data);
    return response.data;
  },
};
