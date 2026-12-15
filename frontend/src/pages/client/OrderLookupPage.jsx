import { useState } from "react";
import { Link } from "react-router-dom";
import { orderService } from "../../services/orderService";
import { getCurrentUser } from "../../services/authService";
import {
  formatCurrency,
  formatDateTime,
  getOrderStatusInfo,
  parseApiError,
} from "../../utils/formatters";

export default function OrderLookupPage() {
  const currentUser = getCurrentUser();
  const [searchMode, setSearchMode] = useState("phone");
  const [queryValue, setQueryValue] = useState(() =>
    currentUser?.role === "Customer" && currentUser?.phone ? currentUser.phone : ""
  );
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSearch(e) {
    e.preventDefault();
    const trimmed = queryValue.trim();
    if (!trimmed) {
      setErrorMessage("Vui lòng nhập số điện thoại hoặc mã đơn hàng để tra cứu.");
      return;
    }

    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    setHasSearched(true);
    setSelectedOrder(null);

    try {
      if (searchMode === "id") {
        const order = await orderService.getById(trimmed);
        setOrders([order]);
        setSelectedOrder(order);
      } else {
        const list = await orderService.getAll({ phone: trimmed });
        const sorted = [...list].sort((a, b) => Number(b.id) - Number(a.id));
        setOrders(sorted);
        if (sorted.length > 0) {
          setSelectedOrder(sorted[0]);
        }
      }
    } catch (error) {
      setOrders([]);
      setErrorMessage(parseApiError(error, "Không tìm thấy đơn hàng phù hợp.").message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelSelectedOrder() {
    if (!selectedOrder) return;
    if (!window.confirm(`Bạn có chắc muốn hủy đơn hàng #${selectedOrder.id}?`)) {
      return;
    }
    setErrorMessage("");
    setSuccessMessage("");
    try {
      setCancelling(true);
      const updated = await orderService.cancel(selectedOrder.id, "Khách hàng yêu cầu hủy đơn");
      setSelectedOrder(updated);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setSuccessMessage(`Đã hủy đơn hàng #${updated.id} và hoàn lại tồn kho.`);
    } catch (error) {
      setErrorMessage(parseApiError(error, "Không thể hủy đơn hàng này.").message);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Tra cứu đơn hàng
        </h1>
        <Link to="/products" className="link-pill">
          ← Tiếp tục mua sắm
        </Link>
      </div>

      <section className="admin-card lookup-card">
        <form onSubmit={handleSearch} className="lookup-form">
          <select
            value={searchMode}
            onChange={(e) => setSearchMode(e.target.value)}
            className="admin-filter-select"
          >
            <option value="phone">Tìm theo Số điện thoại</option>
            <option value="id">Tìm theo Mã đơn hàng (#ID)</option>
          </select>

          <input
            type="text"
            value={queryValue}
            onChange={(e) => setQueryValue(e.target.value)}
            placeholder={
              searchMode === "phone"
                ? "Nhập số điện thoại (ví dụ: 0901234567)..."
                : "Nhập mã đơn hàng (ví dụ: 1)..."
            }
          />

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Đang tìm..." : "Tra cứu"}
          </button>
        </form>

        {errorMessage && (
          <div className="alert-error" style={{ marginTop: 14, marginBottom: 0 }}>
            {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="alert-success" style={{ marginTop: 14, marginBottom: 0 }}>
            {successMessage}
          </div>
        )}
      </section>

      {hasSearched && !loading && !errorMessage && orders.length === 0 && (
        <div className="card-box" style={{ marginTop: 18 }}>
          <p>Không tìm thấy đơn hàng nào khớp với thông tin đã nhập.</p>
        </div>
      )}

      {orders.length > 0 && (
        <div className="admin-two-col" style={{ marginTop: 18 }}>
          <section className="admin-card">
            <h2 className="admin-card-title">Danh sách đơn hàng ({orders.length})</h2>
            <div className="lookup-order-list">
              {orders.map((order) => {
                const statusInfo = getOrderStatusInfo(order.status);
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <button
                    key={order.id}
                    type="button"
                    className={`lookup-order-item ${isSelected ? "active" : ""}`}
                    onClick={() => setSelectedOrder(order)}
                  >
                    <div className="lookup-order-top">
                      <strong>Đơn #{order.id}</strong>
                      <span className={`status-badge ${statusInfo.badgeClass}`}>
                        {statusInfo.label}
                      </span>
                    </div>
                    <div>{order.customerName} — {order.customerPhone}</div>
                    <div className="lookup-order-bottom">
                      <span>{formatDateTime(order.orderDate)}</span>
                      <strong style={{ color: "var(--coral-accent)" }}>
                        {formatCurrency(order.totalAmount)}
                      </strong>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {selectedOrder && (
            <section className="admin-card">
              <h2 className="admin-card-title">Chi tiết đơn hàng #{selectedOrder.id}</h2>
              <div className="order-detail-meta">
                <div><strong>Khách hàng:</strong> {selectedOrder.customerName}</div>
                <div><strong>Số điện thoại:</strong> {selectedOrder.customerPhone}</div>
                <div><strong>Địa chỉ nhận:</strong> {selectedOrder.shippingAddress}</div>
                <div><strong>Thanh toán:</strong> {selectedOrder.paymentMethod}</div>
                <div>
                  <strong>Trạng thái:</strong>{" "}
                  <span className={`status-badge ${getOrderStatusInfo(selectedOrder.status).badgeClass}`}>
                    {getOrderStatusInfo(selectedOrder.status).label}
                  </span>
                </div>
                {selectedOrder.notes && <div><strong>Ghi chú:</strong> {selectedOrder.notes}</div>}
              </div>

              <table className="order-table" style={{ marginBottom: 12 }}>
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Đơn giá</th>
                    <th>SL</th>
                    <th>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items?.map((item) => (
                    <tr key={item.id}>
                      <td>{item.productName}</td>
                      <td>{formatCurrency(item.price)}</td>
                      <td>{item.quantity}</td>
                      <td><strong>{formatCurrency(item.subtotal)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="cart-total-row" style={{ marginBottom: 0 }}>
                <span>Tổng thanh toán:</span>
                <span className="total-price">{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>

              {(selectedOrder.status === "PENDING" || selectedOrder.status === "CONFIRMED") && (
                <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="btn-sm btn-sm-delete"
                    style={{ padding: "8px 14px", fontSize: "0.86rem" }}
                    disabled={cancelling}
                    onClick={handleCancelSelectedOrder}
                  >
                    {cancelling ? "Đang hủy..." : "Hủy đơn hàng"}
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
