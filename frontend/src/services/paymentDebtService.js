import { paymentApi } from "./api";

export const paymentDebtService = {
  getAllPayments: async (params) => {
    const response = await paymentApi.get("/payments", { params });
    return response.data;
  },
  getSummary: async () => {
    const response = await paymentApi.get("/payments/summary");
    return response.data;
  },
  getQrPreview: async (amount, info) => {
    const response = await paymentApi.get("/payments/qr-preview", {
      params: { amount, info },
    });
    return response.data;
  },
  createPayment: async (data) => {
    const response = await paymentApi.post("/payments", data);
    return response.data;
  },
  confirmPayment: async (id) => {
    const response = await paymentApi.patch(`/payments/${id}/confirm`);
    return response.data;
  },
  refundPayment: async (id) => {
    const response = await paymentApi.patch(`/payments/${id}/refund`);
    return response.data;
  },
  getCustomerDebts: async (params) => {
    const response = await paymentApi.get("/debts/customers", { params });
    return response.data;
  },
  payCustomerDebt: async (id, data) => {
    const response = await paymentApi.post(`/debts/customers/${id}/pay`, data);
    return response.data;
  },
  getSupplierDebts: async (params) => {
    const response = await paymentApi.get("/debts/suppliers", { params });
    return response.data;
  },
  paySupplierDebt: async (id, data) => {
    const response = await paymentApi.post(`/debts/suppliers/${id}/pay`, data);
    return response.data;
  },
};
