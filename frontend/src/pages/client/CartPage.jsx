import { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { orderService } from "../../services/orderService";
import { formatCurrency, parseApiError } from "../../utils/formatters";

export default function CartPage() {
  const navigate = useNavigate();
  const {
    cartItems = [],
    updateCartQuantity,
    removeFromCart,
    clearCart,
  } = useOutletContext() || {};

  const [customerInfo, setCustomerInfo] = useState({
    customerName: "",
    customerPhone: "",
    shippingAddress: "",
    paymentMethod: "COD",
    notes: "",
  });
  const [loading, setLoading] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );

  function handleCustomerChange(e) {
    const { name, value } = e.target;
    setCustomerInfo((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  async function handleCheckout(e) {
    e.preventDefault();
    setOrderError("");
    setFieldErrors({});

    if (cartItems.length === 0) {
      setOrderError("Giỏ hàng đang trống. Vui lòng chọn sản phẩm trước khi đặt hàng!");
      return;
    }

    const orderData = {
      customerName: customerInfo.customerName.trim(),
      customerPhone: customerInfo.customerPhone.trim(),
      shippingAddress: customerInfo.shippingAddress.trim(),
      paymentMethod: customerInfo.paymentMethod,
      notes: customerInfo.notes.trim() || null,
      items: cartItems.map((item) => ({
        productId: item.id,
        quantity: Number(item.quantity),
      })),
    };

    try {
      setLoading(true);
      const result = await orderService.create(orderData);
      if (clearCart) clearCart();
      navigate("/order-success", { state: { order: result } });
    } catch (error) {
      const parsed = parseApiError(error, "Không thể đặt hàng!");
      setOrderError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Giỏ hàng
        </h1>
        <Link to="/products" className="link-pill">
          ← Tiếp tục mua sắm
        </Link>
      </div>

      {cartItems.length === 0 ? (
        <div className="card-box" style={{ textAlign: "center" }}>
          <h2 className="section-title" style={{ justifyContent: "center" }}>
            Giỏ hàng đang trống
          </h2>
          <Link to="/products" className="btn-primary">
            Mua sắm ngay
          </Link>
        </div>
      ) : (
        <div className="cart-page-grid">
          <section className="admin-card">
            <div className="admin-toolbar">
              <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
                Sản phẩm đã chọn ({cartItems.length} loại)
              </h2>
              <button
                type="button"
                className="btn-remove"
                onClick={() => clearCart && clearCart()}
              >
                Xóa tất cả
              </button>
            </div>

            <div className="table-responsive" style={{ marginTop: 12 }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Đơn giá</th>
                    <th>Số lượng</th>
                    <th>Thành tiền</th>
                    <th style={{ width: 80 }}>Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  {cartItems.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="admin-table-prod">
                          <img
                            src={item.imageUrl || "/images/default-product.jpg"}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.src = "/images/default-product.jpg";
                            }}
                          />
                          <div>
                            <Link to={`/products/${item.id}`} className="link-strong">
                              {item.name}
                            </Link>
                            {item.categoryName && (
                              <div className="text-muted-cell" style={{ fontSize: "0.78rem" }}>
                                {item.categoryName}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{formatCurrency(item.price)}</td>
                      <td>
                        <div className="stepper">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity &&
                              updateCartQuantity(item.id, Number(item.quantity) - 1)
                            }
                          >
                            -
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity &&
                              updateCartQuantity(item.id, Number(item.quantity) + 1)
                            }
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: "var(--coral-accent)" }}>
                          {formatCurrency(Number(item.price) * Number(item.quantity))}
                        </strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-remove"
                          onClick={() => removeFromCart && removeFromCart(item.id)}
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Thông tin giao hàng</h2>

            {orderError && <div className="alert-error">{orderError}</div>}

            <form onSubmit={handleCheckout} noValidate className="admin-form">
              <div className="form-field">
                <label htmlFor="cart-customerName">Họ tên khách hàng *</label>
                <input
                  id="cart-customerName"
                  name="customerName"
                  type="text"
                  placeholder="Nguyễn Ngọc Minh Thư"
                  value={customerInfo.customerName}
                  onChange={handleCustomerChange}
                  className={fieldErrors.customerName ? "input-invalid" : ""}
                />
                {fieldErrors.customerName && (
                  <span className="field-error">{fieldErrors.customerName}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="cart-customerPhone">Số điện thoại *</label>
                <input
                  id="cart-customerPhone"
                  name="customerPhone"
                  type="text"
                  placeholder="0901234567"
                  value={customerInfo.customerPhone}
                  onChange={handleCustomerChange}
                  className={fieldErrors.customerPhone ? "input-invalid" : ""}
                />
                {fieldErrors.customerPhone && (
                  <span className="field-error">{fieldErrors.customerPhone}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="cart-shippingAddress">Địa chỉ nhận hàng *</label>
                <input
                  id="cart-shippingAddress"
                  name="shippingAddress"
                  type="text"
                  placeholder="Số nhà, đường, quận/huyện, tỉnh/TP"
                  value={customerInfo.shippingAddress}
                  onChange={handleCustomerChange}
                  className={fieldErrors.shippingAddress ? "input-invalid" : ""}
                />
                {fieldErrors.shippingAddress && (
                  <span className="field-error">{fieldErrors.shippingAddress}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="cart-paymentMethod">Phương thức thanh toán</label>
                <select
                  id="cart-paymentMethod"
                  name="paymentMethod"
                  value={customerInfo.paymentMethod}
                  onChange={handleCustomerChange}
                >
                  <option value="COD">Thanh toán khi nhận hàng (COD)</option>
                  <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="cart-notes">Ghi chú đơn hàng</label>
                <textarea
                  id="cart-notes"
                  name="notes"
                  rows={2}
                  placeholder="Giao giờ hành chính..."
                  value={customerInfo.notes}
                  onChange={handleCustomerChange}
                />
              </div>

              <div className="cart-total-row">
                <span>Tổng thanh toán:</span>
                <span className="total-price">{formatCurrency(totalAmount)}</span>
              </div>

              <button type="submit" className="btn-success" disabled={loading}>
                {loading ? "Đang xử lý đơn hàng..." : "Xác nhận đặt hàng"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
