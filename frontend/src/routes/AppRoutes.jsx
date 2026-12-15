import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import ClientLayout from "../layouts/ClientLayout";
import AdminLayout from "../layouts/AdminLayout";
import PosLayout from "../layouts/PosLayout";
import HomePage from "../pages/client/HomePage";
import ProductListPage from "../pages/client/ProductListPage";
import ProductDetailPage from "../pages/client/ProductDetailPage";
import CartPage from "../pages/client/CartPage";
import OrderSuccessPage from "../pages/client/OrderSuccessPage";
import OrderLookupPage from "../pages/client/OrderLookupPage";
import CustomerPortalPage from "../pages/client/CustomerPortalPage";
import StaffPortalPage from "../pages/client/StaffPortalPage";
import LoginPage from "../pages/client/LoginPage";
import PosPage from "../pages/pos/PosPage";
import DashboardPage from "../pages/admin/DashboardPage";
import CategoryManagePage from "../pages/admin/CategoryManagePage";
import BrandManagePage from "../pages/admin/BrandManagePage";
import SupplierManagePage from "../pages/admin/SupplierManagePage";
import ProductManagePage from "../pages/admin/ProductManagePage";
import InventoryManagePage from "../pages/admin/InventoryManagePage";
import OrderManagePage from "../pages/admin/OrderManagePage";
import CustomerManagePage from "../pages/admin/CustomerManagePage";
import PaymentDebtManagePage from "../pages/admin/PaymentDebtManagePage";
import EmployeeManagePage from "../pages/admin/EmployeeManagePage";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/pos" element={<PosLayout />}>
          <Route index element={<PosPage />} />
        </Route>

        <Route element={<ClientLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductListPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrderLookupPage />} />
          <Route path="/order-success" element={<OrderSuccessPage />} />
          <Route path="/customer-portal" element={<CustomerPortalPage />} />
          <Route path="/staff-portal" element={<StaffPortalPage />} />
        </Route>

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="categories" element={<CategoryManagePage />} />
          <Route path="brands" element={<BrandManagePage />} />
          <Route path="suppliers" element={<SupplierManagePage />} />
          <Route path="products" element={<ProductManagePage />} />
          <Route path="inventory" element={<InventoryManagePage />} />
          <Route path="orders" element={<OrderManagePage />} />
          <Route path="customers" element={<CustomerManagePage />} />
          <Route path="payments" element={<PaymentDebtManagePage />} />
          <Route path="employees" element={<EmployeeManagePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
