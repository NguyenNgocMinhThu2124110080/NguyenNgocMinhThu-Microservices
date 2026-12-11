import { productApi } from "./api";

export const productService = {
  getAll: async (params) => {
    const response = await productApi.get("/products", { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await productApi.get(`/products/${id}`);
    return response.data;
  },

  uploadImages: async (files) => {
    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append("files", file);
    });
    const response = await productApi.post("/products/images", formData);
    return response.data?.urls || [];
  },

  create: async (data) => {
    const response = await productApi.post("/products", data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await productApi.put(`/products/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await productApi.delete(`/products/${id}`);
    return response.data;
  },
};
