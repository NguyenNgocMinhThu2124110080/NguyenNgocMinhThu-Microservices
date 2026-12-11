import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import { productService } from "../../services/productService";
import { orderService } from "../../services/orderService";
import { inventoryService } from "../../services/inventoryService";
import { paymentDebtService } from "../../services/paymentDebtService";
import { customerService } from "../../services/customerService";
import { employeeService } from "../../services/employeeService";
import { formatCurrency, formatDateTime, getOrderStatusInfo } from "../../utils/formatters";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    categories: 0,
    brands: 0,
    products: 0,
    orders: 0,
    pendingOrders: 0,
    revenue: 0,
    lowStockCount: 0,
    customers: 0,
    employees: 0,
    pendingShifts: 0,
    totalIncome: 0,
    totalExpense: 0,
    customerReceivable: 0,
    supplierPayable: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [warning, setWarning] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      setLoading(true);
      setWarning("");
      const [
        catRes,
        brandRes,
        prodRes,
        orderRes,
        invLowRes,
        paySumRes,
        custRes,
        empRes,
        regRes,
      ] = await Promise.allSettled([
        categoryService.getAll(),
        brandService.getAll(),
        productService.getAll(),
        orderService.getAll(),
        inventoryService.getAll({ lowStock: true }),
        paymentDebtService.getSummary(),
        customerService.getAll(),
        employeeService.getEmployees(),
        employeeService.getRegistrations({ status: "PENDING" }),
      ]);

      const cats = catRes.status === "fulfilled" ? catRes.value : [];
      const brands = brandRes.status === "fulfilled" ? brandRes.value : [];
      const prods = prodRes.status === "fulfilled" ? prodRes.value : [];
      const orders = orderRes.status === "fulfilled" ? orderRes.value : [];
      const lowStocks = invLowRes.status === "fulfilled" ? invLowRes.value : [];
      const paySummary = paySumRes.status === "fulfilled" ? paySumRes.value : null;
      const customers = custRes.status === "fulfilled" ? custRes.value : [];
      const employees = empRes.status === "fulfilled" ? empRes.value : [];
      const pendingShifts = regRes.status === "fulfilled" ? regRes.value : [];

      const failedServices = [];
      if (prodRes.status === "rejected") failedServices.push("Product (8081)");
      if (orderRes.status === "rejected") failedServices.push("Order (8082)");
      if (invLowRes.status === "rejected") failedServices.push("Inventory (8083)");
      if (custRes.status === "rejected") failedServices.push("Customer (8084)");
      if (paySumRes.status === "rejected") failedServices.push("Payment & Debt (8085)");
      if (empRes.status === "rejected") failedServices.push("Employee (8086)");

      if (failedServices.length > 0) {
        setWarning(`Chưa kết nối được service: ${failedServices.join(", ")}. Hãy khởi động các service tương ứng để xem đầy đủ số liệu.`);
      }

      const pendingCount = orders.filter((o) => o.status === "PENDING").length;
      const totalRevenue = orders
        .filter((o) => o.status !== "CANCELLED")
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

      setStats({
        categories: cats.length,
        brands: brands.length,
        products: prods.length,
        orders: orders.length,
        pendingOrders: pendingCount,
        revenue: totalRevenue,
        lowStockCount: lowStocks.length,
        customers: customers.length,
        employees: employees.length,
        pendingShifts: pendingShifts.length,
        totalIncome: paySummary?.totalIncome || 0,
        totalExpense: paySummary?.totalExpense || 0,
        customerReceivable: paySummary?.totalCustomerReceivable || 0,
        supplierPayable: paySummary?.totalSupplierPayable || 0,
      });

      const sorted = [...orders].sort((a, b) => Number(b.id) - Number(a.id));
      setRecentOrders(sorted.slice(0, 5));
      setLowStockItems(lowStocks.slice(0, 5));
      setLoading(false);
    }
    loadStats();
  }, []);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Tổng quan &amp; Báo cáo hệ thống
        </h1>
      </div>

      {warning && <div className="alert-error">{warning}</div>}

      <div className="stat-grid">
        <Link to="/admin/products" className="stat-card stat-card-link">
          <div className="stat-label">Sản phẩm ({stats.categories} loại / {stats.brands} hãng)</div>
          <div className="stat-value">{stats.products}</div>
        </Link>

        <Link to="/admin/orders" className="stat-card stat-card-link">
          <div className="stat-label">Đơn hàng</div>
          <div className="stat-value">{stats.orders}</div>
          <span className="stat-hint">{stats.pendingOrders} chờ xác nhận</span>
        </Link>

        <div className="stat-card">
          <div className="stat-label">Doanh thu bán hàng</div>
          <div className="stat-value stat-value-revenue">{formatCurrency(stats.revenue)}</div>
        </div>

        <Link to="/admin/inventory" className="stat-card stat-card-link">
          <div className="stat-label">Cảnh báo tồn kho thấp</div>
          <div className="stat-value" style={{ color: stats.lowStockCount > 0 ? "var(--coral-accent)" : "var(--sage-accent)" }}>
            {stats.lowStockCount}
          </div>
          <span className="stat-hint">Kiểm tra &amp; lập phiếu nhập</span>
        </Link>

        <Link to="/admin/customers" className="stat-card stat-card-link">
          <div className="stat-label">Khách hàng thành viên</div>
          <div className="stat-value">{stats.customers}</div>
        </Link>

        <Link to="/admin/payments" className="stat-card stat-card-link">
          <div className="stat-label">Công nợ Phải thu / Phải trả</div>
          <div className="stat-value" style={{ fontSize: "1.15rem" }}>
            {formatCurrency(stats.customerReceivable)}
          </div>
          <span className="stat-hint">Nợ NCC: {formatCurrency(stats.supplierPayable)}</span>
        </Link>

        <Link to="/admin/payments" className="stat-card stat-card-link">
          <div className="stat-label">Dòng tiền Thu / Chi</div>
          <div className="stat-value" style={{ fontSize: "1.15rem", color: "var(--sage-accent)" }}>
            {formatCurrency(stats.totalIncome)}
          </div>
          <span className="stat-hint">Đã chi: {formatCurrency(stats.totalExpense)}</span>
        </Link>

        <Link to="/admin/employees" className="stat-card stat-card-link">
          <div className="stat-label">Nhân sự</div>
          <div className="stat-value">{stats.employees}</div>
          <span className="stat-hint">{stats.pendingShifts} ca chờ duyệt</span>
        </Link>
      </div>

      <div className="admin-two-col" style={{ marginTop: 20 }}>
        <section className="admin-card">
          <div className="admin-toolbar">
            <h2 className="admin-card-title" style={{ marginBottom: 0 }}>Đơn hàng gần đây</h2>
            <Link to="/admin/orders" className="link-pill">Xem tất cả →</Link>
          </div>
          {loading ? (
            <p className="admin-empty-text">Đang tải dữ liệu...</p>
          ) : recentOrders.length === 0 ? (
            <p className="admin-empty-text">Chưa có đơn hàng nào.</p>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã ĐH</th>
                    <th>Khách hàng</th>
                    <th>Tổng tiền</th>
                    <th>Trạng thái</th>
                    <th>Ngày đặt</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => {
                    const statusInfo = getOrderStatusInfo(order.status);
                    return (
                      <tr key={order.id}>
                        <td><strong>#{order.id}</strong></td>
                        <td>{order.customerName}</td>
                        <td><strong>{formatCurrency(order.totalAmount)}</strong></td>
                        <td><span className={`status-badge ${statusInfo.badgeClass}`}>{statusInfo.label}</span></td>
                        <td className="text-muted-cell">{formatDateTime(order.orderDate)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-toolbar">
            <h2 className="admin-card-title" style={{ marginBottom: 0 }}>Sản phẩm sắp hết hàng</h2>
            <Link to="/admin/inventory" className="link-pill">Nhập kho →</Link>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="admin-empty-text">Tồn kho đều đang ở mức an toàn.</p>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Tồn hiện tại</th>
                    <th>Ngưỡng tối thiểu</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockItems.map((inv) => (
                    <tr key={inv.id}>
                      <td><strong>{inv.productName}</strong> (#{inv.productId})</td>
                      <td><strong style={{ color: "var(--coral-accent)" }}>{inv.quantity}</strong></td>
                      <td>{inv.minThreshold}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
