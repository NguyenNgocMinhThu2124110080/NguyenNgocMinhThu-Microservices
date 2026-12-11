import { inventoryApi } from "./api";

export const inventoryService = {
  getAll: async (params) => {
    const response = await inventoryApi.get("/inventories", { params });
    return response.data;
  },
  getByProductId: async (productId) => {
    const response = await inventoryApi.get(`/inventories/product/${productId}`);
    return response.data;
  },
  update: async (id, data) => {
    const response = await inventoryApi.put(`/inventories/${id}`, data);
    return response.data;
  },
  importStock: async (data) => {
    const response = await inventoryApi.post("/inventories/import", data);
    return response.data;
  },
  adjustStock: async (data) => {
    const response = await inventoryApi.post("/inventories/adjust", data);
    return response.data;
  },
  syncFromProducts: async () => {
    const response = await inventoryApi.post("/inventories/sync");
    return response.data;
  },
  getTransactions: async (productId) => {
    const params = productId ? { productId } : undefined;
    const response = await inventoryApi.get("/inventories/transactions", { params });
    return response.data;
  },
  getImportReceipts: async (supplierId) => {
    const params = supplierId ? { supplierId } : undefined;
    const response = await inventoryApi.get("/import-receipts", { params });
    return response.data;
  },
  createImportReceipt: async (data) => {
    const response = await inventoryApi.post("/import-receipts", data);
    return response.data;
  },
};
