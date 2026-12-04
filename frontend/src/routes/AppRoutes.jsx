import { BrowserRouter, Routes, Route } from "react-router-dom";
import ClientLayout from "../layouts/ClientLayout";
import AdminLayout from "../layouts/AdminLayout";
import HomePage from "../pages/client/HomePage";
import ProductListPage from "../pages/client/ProductListPage";
import ProductDetailPage from "../pages/client/ProductDetailPage";
import CartPage from "../pages/client/CartPage";
import OrderSuccessPage from "../pages/client/OrderSuccessPage";
import OrderLookupPage from "../pages/client/OrderLookupPage";
import DashboardPage from "../pages/admin/DashboardPage";
import CategoryManagePage from "../pages/admin/CategoryManagePage";
import BrandManagePage from "../pages/admin/BrandManagePage";
import ProductManagePage from "../pages/admin/ProductManagePage";
import OrderManagePage from "../pages/admin/OrderManagePage";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<ClientLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductListPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrderLookupPage />} />
          <Route path="/order-success" element={<OrderSuccessPage />} />
        </Route>

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="categories" element={<CategoryManagePage />} />
          <Route path="brands" element={<BrandManagePage />} />
          <Route path="products" element={<ProductManagePage />} />
          <Route path="orders" element={<OrderManagePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
