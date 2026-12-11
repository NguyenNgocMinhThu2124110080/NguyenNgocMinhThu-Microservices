import axios from "axios";

// Kết nối Product Service (8081)
export const productApi = axios.create({
  baseURL: import.meta.env.VITE_PRODUCT_API_URL || "http://localhost:8081/api",
  timeout: 10000,
});

// Kết nối Order Service (8082)
export const orderApi = axios.create({
  baseURL: import.meta.env.VITE_ORDER_API_URL || "http://localhost:8082/api",
  timeout: 10000,
});

// Kết nối Inventory Service (8083)
export const inventoryApi = axios.create({
  baseURL: import.meta.env.VITE_INVENTORY_API_URL || "http://localhost:8083/api",
  timeout: 10000,
});

// Kết nối Customer Service (8084)
export const customerApi = axios.create({
  baseURL: import.meta.env.VITE_CUSTOMER_API_URL || "http://localhost:8084/api",
  timeout: 10000,
});

// Kết nối Payment & Debt Service (8085)
export const paymentApi = axios.create({
  baseURL: import.meta.env.VITE_PAYMENT_API_URL || "http://localhost:8085/api",
  timeout: 10000,
});

// Kết nối Employee Service (8086)
export const employeeApi = axios.create({
  baseURL: import.meta.env.VITE_EMPLOYEE_API_URL || "http://localhost:8086/api",
  timeout: 10000,
});
