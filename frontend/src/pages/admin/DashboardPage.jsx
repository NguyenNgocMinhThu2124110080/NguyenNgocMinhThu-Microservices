import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import { productService } from "../../services/productService";
import { orderService } from "../../services/orderService";
import { formatCurrency, formatDateTime, getOrderStatusInfo } from "../../utils/formatters";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    categories: 0,
    brands: 0,
    products: 0,
    orders: 0,
    pendingOrders: 0,
    revenue: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [warning, setWarning] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      setLoading(true);
      setWarning("");
      const [catRes, brandRes, prodRes, orderRes] = await Promise.allSettled([
        categoryService.getAll(),
        brandService.getAll(),
        productService.getAll(),
        orderService.getAll(),
      ]);

      const cats = catRes.status === "fulfilled" ? catRes.value : [];
      const brands = brandRes.status === "fulfilled" ? brandRes.value : [];
      const prods = prodRes.status === "fulfilled" ? prodRes.value : [];
      const orders = orderRes.status === "fulfilled" ? orderRes.value : [];

      const failedServices = [];
      if (catRes.status === "rejected" || brandRes.status === "rejected" || prodRes.status === "rejected") {
        failedServices.push("Product Service (8081)");
      }
      if (orderRes.status === "rejected") {
        failedServices.push("Order Service (8082)");
      }
      if (failedServices.length > 0) {
        setWarning(`Chưa kết nối được: ${failedServices.join(", ")}. Hãy kiểm tra các service Backend đang chạy.`);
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
      });

      const sorted = [...orders].sort((a, b) => Number(b.id) - Number(a.id));
      setRecentOrders(sorted.slice(0, 6));
      setLoading(false);
    }
    loadStats();
  }, []);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Tổng quan
        </h1>
      </div>

      {warning && <div className="alert-error">{warning}</div>}

      <div className="stat-grid">
        <Link to="/admin/categories" className="stat-card stat-card-link">
          <div className="stat-label">Loại sản phẩm</div>
          <div className="stat-value">{stats.categories}</div>
        </Link>

        <Link to="/admin/brands" className="stat-card stat-card-link">
          <div className="stat-label">Thương hiệu</div>
          <div className="stat-value">{stats.brands}</div>
        </Link>

        <Link to="/admin/products" className="stat-card stat-card-link">
          <div className="stat-label">Sản phẩm</div>
          <div className="stat-value">{stats.products}</div>
        </Link>

        <Link to="/admin/orders" className="stat-card stat-card-link">
          <div className="stat-label">Đơn hàng</div>
          <div className="stat-value">{stats.orders}</div>
          <span className="stat-hint">{stats.pendingOrders} chờ xác nhận</span>
        </Link>

        <div className="stat-card">
          <div className="stat-label">Doanh thu</div>
          <div className="stat-value stat-value-revenue">{formatCurrency(stats.revenue)}</div>
        </div>
      </div>

      <section className="admin-card" style={{ marginTop: 20 }}>
        <div className="admin-toolbar">
          <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
            Đơn hàng gần đây
          </h2>
          <Link to="/admin/orders" className="link-pill">
            Xem tất cả →
          </Link>
        </div>

        {loading ? (
          <p className="admin-empty-text">Đang tải dữ liệu...</p>
        ) : recentOrders.length === 0 ? (
          <p className="admin-empty-text">Chưa có đơn hàng nào được tạo.</p>
        ) : (
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã ĐH</th>
                  <th>Khách hàng</th>
                  <th>Số điện thoại</th>
                  <th>Số mặt hàng</th>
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
                      <td>{order.customerPhone}</td>
                      <td>{order.items?.length || 0} SP</td>
                      <td><strong>{formatCurrency(order.totalAmount)}</strong></td>
                      <td>
                        <span className={`status-badge ${statusInfo.badgeClass}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="text-muted-cell">{formatDateTime(order.orderDate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
