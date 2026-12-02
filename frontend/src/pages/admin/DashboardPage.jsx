import { useEffect, useState } from "react";
import { categoryService } from "../../services/categoryService";
import { productService } from "../../services/productService";
import { orderService } from "../../services/orderService";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    categories: 0,
    products: 0,
    orders: 0,
  });

  useEffect(() => {
    async function loadStats() {
      try {
        const [cats, prods, orders] = await Promise.all([
          categoryService.getAll(),
          productService.getAll(),
          orderService.getAll(),
        ]);
        setStats({
          categories: cats.length,
          products: prods.length,
          orders: orders.length,
        });
      } catch {
        // Bỏ qua nếu một trong các service chưa bật
      }
    }
    loadStats();
  }, []);

  return (
    <div>
      <h1 className="section-title">Tổng quan quản trị (Admin)</h1>
      <p style={{ color: "#4b5563" }}>
        Trang tổng quan kết nối tới Product Service (8081) và Order Service (8082). Các
        chức năng CRUD quản trị sẽ được hoàn thiện ở Câu E.
      </p>

      <div className="stat-grid">
        <div className="stat-card">
          <div>Loại sản phẩm</div>
          <div className="stat-value">{stats.categories}</div>
        </div>
        <div className="stat-card">
          <div>Sản phẩm</div>
          <div className="stat-value">{stats.products}</div>
        </div>
        <div className="stat-card">
          <div>Đơn hàng</div>
          <div className="stat-value">{stats.orders}</div>
        </div>
      </div>
    </div>
  );
}
