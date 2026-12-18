import { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { orderService } from "../../services/orderService";
import { customerService } from "../../services/customerService";
import { paymentDebtService } from "../../services/paymentDebtService";
import { getCurrentUser } from "../../services/authService";
import { formatCurrency, parseApiError } from "../../utils/formatters";
import { getProductImageUrl } from "../../utils/productImages";

export default function CartPage() {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const {
    cartItems = [],
    updateCartQuantity,
    removeFromCart,
    clearCart,
  } = useOutletContext() || {};

  const [customerInfo, setCustomerInfo] = useState(() => ({
    customerName: currentUser?.role === "Customer" ? currentUser.fullName.split(" (")[0] : "",
    customerPhone: currentUser?.role === "Customer" ? currentUser.phone || "" : "",
    shippingAddress: "",
    paymentMethod: "COD",
    notes: "",
  }));
  const [matchedCustomer, setMatchedCustomer] = useState(null);
  const [pointsToUse, setPointsToUse] = useState(0);
  const [pointsDiscount, setPointsDiscount] = useState(0);
  const [partialPaid, setPartialPaid] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [loyaltyMsg, setLoyaltyMsg] = useState("");

  const [loading, setLoading] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [stockNotice, setStockNotice] = useState("");

  async function handleChangeQty(item, delta) {
    setStockNotice("");
    if (!updateCartQuantity) return;
    const result = await updateCartQuantity(item.id, Number(item.quantity) + delta);
    if (result && result.ok === false) {
      setStockNotice(result.message);
    }
  }

  const subtotalAmount = cartItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );
  const finalAmount = Math.max(0, subtotalAmount - Number(pointsDiscount || 0));

  function handleCustomerChange(e) {
    const { name, value } = e.target;
    setCustomerInfo((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (name === "paymentMethod") {
      if (value === "COD") {
        setPartialPaid("");
      } else if (value === "QR" || value === "BANK_TRANSFER") {
        refreshQr(finalAmount);
      }
    }
  }

  async function refreshQr(amt) {
    try {
      const qr = await paymentDebtService.getQrPreview(amt, "MITHORA-ORDER");
      setQrUrl(qr.qrUrl);
    } catch {
      setQrUrl("");
    }
  }

  async function handleLookupMember() {
    setLoyaltyMsg("");
    setMatchedCustomer(null);
    setPointsToUse(0);
    setPointsDiscount(0);
    const phone = customerInfo.customerPhone.trim();
    if (!phone) {
      setLoyaltyMsg("Vui lòng nhập SĐT trước khi kiểm tra điểm thành viên.");
      return;
    }
    try {
      const cust = await customerService.getByPhone(phone);
      setMatchedCustomer(cust);
      setCustomerInfo((prev) => ({
        ...prev,
        customerName: prev.customerName.trim() || cust.fullName || "",
        shippingAddress: prev.shippingAddress.trim() || cust.address || "",
      }));
      setLoyaltyMsg(`Thành viên ${cust.fullName} (${cust.tier}) • Đang có ${cust.points} điểm.`);
    } catch {
      setLoyaltyMsg("Chưa có tài khoản thành viên cho SĐT này (đặt hàng sẽ tự tạo hồ sơ tích điểm).");
    }
  }

  async function handlePreviewPoints(ptsVal) {
    const pts = Math.max(0, Number(ptsVal) || 0);
    setPointsToUse(pts);
    if (!matchedCustomer || pts <= 0) {
      setPointsDiscount(0);
      return;
    }
    try {
      const preview = await customerService.previewRedeem({
        customerId: matchedCustomer.id,
        pointsToUse: pts,
      });
      setPointsDiscount(Number(preview.discountAmount || 0));
      setOrderError("");
    } catch (error) {
      setPointsDiscount(0);
      setOrderError(parseApiError(error, "Không đủ điểm thưởng để đổi.").message);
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
      customerId: matchedCustomer?.id || null,
      usedPoints: Number(pointsToUse || 0),
      paidAmount:
        customerInfo.paymentMethod === "COD"
          ? 0
          : partialPaid === ""
            ? null
            : Number(partialPaid),
      orderChannel: "ONLINE",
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
        <h1 className="section-title" style={{ marginBottom: 0 }}>Giỏ hàng</h1>
        <Link to="/products" className="link-pill">← Tiếp tục mua sắm</Link>
      </div>

      {cartItems.length === 0 ? (
        <div className="card-box" style={{ textAlign: "center" }}>
          <h2 className="section-title" style={{ justifyContent: "center" }}>Giỏ hàng đang trống</h2>
          <Link to="/products" className="btn-primary">Mua sắm ngay</Link>
        </div>
      ) : (
        <div className="cart-page-grid">
          <section className="admin-card">
            <div className="admin-toolbar">
              <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
                Sản phẩm đã chọn ({cartItems.length} loại)
              </h2>
              <button type="button" className="btn-remove" onClick={() => clearCart && clearCart()}>
                Xóa tất cả
              </button>
            </div>

            <div className="table-responsive" style={{ marginTop: 12 }}>
              {stockNotice && <div className="alert-error">{stockNotice}</div>}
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
                            src={getProductImageUrl(item)}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.src = "/images/default-product.jpg";
                            }}
                          />
                          <div>
                            <Link to={`/products/${item.id}`} className="link-strong">{item.name}</Link>
                            {item.categoryName && (
                              <div className="text-muted-cell" style={{ fontSize: "0.78rem" }}>{item.categoryName}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{formatCurrency(item.price)}</td>
                      <td>
                        <div className="stepper">
                          <button type="button" onClick={() => handleChangeQty(item, -1)}>-</button>
                          <span>{item.quantity}</span>
                          <button type="button" onClick={() => handleChangeQty(item, 1)}>+</button>
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: "var(--coral-accent)" }}>
                          {formatCurrency(Number(item.price) * Number(item.quantity))}
                        </strong>
                      </td>
                      <td>
                        <button type="button" className="btn-remove" onClick={() => removeFromCart && removeFromCart(item.id)}>Xóa</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Thông tin giao hàng &amp; Thanh toán</h2>
            {orderError && <div className="alert-error">{orderError}</div>}

            <form onSubmit={handleCheckout} noValidate className="admin-form">
              <div className="form-field">
                <label htmlFor="cart-customerPhone">Số điện thoại * (nhập SĐT để kiểm tra điểm thưởng)</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    id="cart-customerPhone"
                    name="customerPhone"
                    type="text"
                    placeholder="0901234567"
                    value={customerInfo.customerPhone}
                    onChange={handleCustomerChange}
                    className={fieldErrors.customerPhone ? "input-invalid" : ""}
                    style={{ flex: 1 }}
                  />
                  <button type="button" className="btn-outline" onClick={handleLookupMember}>Kiểm tra điểm</button>
                </div>
                {fieldErrors.customerPhone && <span className="field-error">{fieldErrors.customerPhone}</span>}
                {loyaltyMsg && <span style={{ fontSize: "0.82rem", color: "var(--sage-accent)", fontWeight: 700 }}>{loyaltyMsg}</span>}
              </div>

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
                {fieldErrors.customerName && <span className="field-error">{fieldErrors.customerName}</span>}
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
                {fieldErrors.shippingAddress && <span className="field-error">{fieldErrors.shippingAddress}</span>}
              </div>

              {matchedCustomer && matchedCustomer.points > 0 && (
                <div className="form-field">
                  <label>Đổi điểm thưởng (tối đa {matchedCustomer.points} điểm)</label>
                  <input
                    type="number"
                    min="0"
                    max={matchedCustomer.points}
                    value={pointsToUse}
                    onChange={(e) => handlePreviewPoints(e.target.value)}
                  />
                </div>
              )}

              <div className="form-row-2">
                <div className="form-field">
                  <label htmlFor="cart-paymentMethod">Phương thức thanh toán</label>
                  <select id="cart-paymentMethod" name="paymentMethod" value={customerInfo.paymentMethod} onChange={handleCustomerChange}>
                    <option value="COD">Tiền mặt khi nhận hàng (COD)</option>
                    <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
                    <option value="QR">Quét mã QR</option>
                  </select>
                </div>
                {customerInfo.paymentMethod === "COD" ? (
                  <div className="form-field">
                    <label>Hình thức thu tiền</label>
                    <input
                      type="text"
                      readOnly
                      value="Thu 100% khi giao thành công"
                      style={{ backgroundColor: "#f4f7fb", color: "var(--navy-ink)", fontWeight: 600 }}
                    />
                  </div>
                ) : (
                  <div className="form-field">
                    <label>Trả trước (bỏ trống = trả đủ)</label>
                    <input
                      type="number"
                      min="0"
                      max={finalAmount}
                      placeholder={`${finalAmount}`}
                      value={partialPaid}
                      onChange={(e) => setPartialPaid(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {(customerInfo.paymentMethod === "QR" || customerInfo.paymentMethod === "BANK_TRANSFER") && (
                <div className="qr-box">
                  <strong>Thanh toán Chuyển khoản / QR MITHORA MART</strong>
                  <div>MB Bank • STK: <strong>0901234567</strong> • Số tiền: <strong>{formatCurrency(finalAmount)}</strong></div>
                  {qrUrl && <img src={qrUrl} alt="QR chuyển khoản" style={{ maxWidth: 160, borderRadius: 8 }} />}
                </div>
              )}

              <div className="form-field">
                <label htmlFor="cart-notes">Ghi chú đơn hàng</label>
                <textarea id="cart-notes" name="notes" rows={2} placeholder="Giao giờ hành chính..." value={customerInfo.notes} onChange={handleCustomerChange} />
              </div>

              {pointsDiscount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.92rem", color: "var(--sage-accent)", fontWeight: 700 }}>
                  <span>Giảm từ {pointsToUse} điểm thưởng:</span>
                  <span>-{formatCurrency(pointsDiscount)}</span>
                </div>
              )}

              <div className="cart-total-row">
                <span>Tổng thanh toán:</span>
                <span className="total-price">{formatCurrency(finalAmount)}</span>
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
