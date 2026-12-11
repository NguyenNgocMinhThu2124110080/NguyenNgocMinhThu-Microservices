import { Link, useLocation } from "react-router-dom";

export default function OrderSuccessPage() {
  const { state } = useLocation();
  const order = state?.order;

  if (!order) {
    return (
      <div className="card-box">
        <h2 className="section-title">Chưa có thông tin đơn hàng</h2>
        <p style={{ marginBottom: 16 }}>
          Vui lòng chọn sản phẩm và đặt hàng để xem chi tiết đơn hàng vừa tạo.
        </p>
        <Link to="/products" className="btn-primary">
          Đi tới danh sách sản phẩm
        </Link>
      </div>
    );
  }

  return (
    <div className="card-box">
      <h1 className="section-title" style={{ color: "var(--sage-accent)" }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        <span>Đặt hàng thành công!</span>
      </h1>
      <p style={{ marginBottom: 16, color: "var(--text-muted)" }}>
        Đơn hàng <strong>#{order.id}</strong> đã được ghi nhận với trạng thái{" "}
        <span className="tag">{order.status}</span>
      </p>

      <div style={{ marginBottom: 16, lineHeight: 1.85 }}>
        <div><strong>Khách hàng:</strong> {order.customerName}</div>
        <div><strong>Số điện thoại:</strong> {order.customerPhone}</div>
        <div><strong>Địa chỉ nhận hàng:</strong> {order.shippingAddress}</div>
        <div><strong>Thanh toán:</strong> {order.paymentMethod} ({order.orderChannel || "ONLINE"})</div>
        {Number(order.discountAmount || 0) > 0 && (
          <div><strong>Giảm giá ({order.usedPoints || 0} điểm):</strong> -{Number(order.discountAmount).toLocaleString("vi-VN")} đ</div>
        )}
        {order.paidAmount !== undefined && order.paidAmount !== null && (
          <div><strong>Đã thanh toán trước:</strong> {Number(order.paidAmount).toLocaleString("vi-VN")} đ</div>
        )}
        {order.notes && <div><strong>Ghi chú:</strong> {order.notes}</div>}
      </div>

      {(order.paymentMethod === "QR" || order.paymentMethod === "BANK_TRANSFER") && (
        <div className="qr-box" style={{ marginBottom: 16 }}>
          <strong>Thông tin chuyển khoản / Quét mã QR cho đơn #{order.id}</strong>
          <div>MB Bank • STK: <strong>0901234567</strong> • MITHORA MART • Nội dung: <strong>MITHORA-DH{order.id}</strong></div>
          <div>Số tiền: <strong>{Number(order.totalAmount || 0).toLocaleString("vi-VN")} đ</strong></div>
        </div>
      )}

      <table className="order-table">
        <thead>
          <tr>
            <th>Sản phẩm</th>
            <th>Đơn giá</th>
            <th>Số lượng</th>
            <th>Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {order.items?.map((item) => (
            <tr key={item.id}>
              <td>{item.productName}</td>
              <td>{`${Number(item.price || 0).toLocaleString("vi-VN")} đ`}</td>
              <td>{item.quantity}</td>
              <td>{`${Number(item.subtotal || 0).toLocaleString("vi-VN")} đ`}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cart-total-row">
        <span>Tổng thanh toán:</span>
        <span className="total-price">{`${Number(order.totalAmount || 0).toLocaleString("vi-VN")} đ`}</span>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link to="/products" className="btn-primary">
          Tiếp tục mua sắm
        </Link>
        <Link to="/orders" className="btn-outline">
          Tra cứu đơn hàng
        </Link>
        <Link to="/" className="chip">
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}
