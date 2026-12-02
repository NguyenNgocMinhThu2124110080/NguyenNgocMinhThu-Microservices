export default function Cart({
  selectedProducts,
  onUpdateQuantity,
  onRemoveItem,
  customerInfo,
  onCustomerChange,
  onCreateOrder,
  loading,
  errorMessage,
}) {
  const totalAmount = selectedProducts.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );

  const totalCount = selectedProducts.reduce(
    (sum, item) => sum + Number(item.quantity),
    0
  );

  return (
    <aside className="cart-panel">
      <div className="cart-header">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="20" r="1.5" />
          <circle cx="17" cy="20" r="1.5" />
          <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 8H7" />
        </svg>
        <span>Giỏ hàng ({totalCount})</span>
      </div>

      <div className="cart-body">
        {errorMessage && <div className="alert-error">{errorMessage}</div>}

        {selectedProducts.length === 0 ? (
          <p className="cart-empty">Chưa có sản phẩm nào trong giỏ.</p>
        ) : (
          <div className="cart-items-list">
            {selectedProducts.map((item) => (
              <div className="cart-item" key={item.id}>
                <div className="cart-item-top">
                  <div>
                    <div className="cart-item-name">{item.name}</div>
                    <div className="product-price">{`${Number(item.price || 0).toLocaleString("vi-VN")} đ`}</div>
                  </div>
                  <button
                    type="button"
                    className="btn-remove"
                    onClick={() => onRemoveItem(item.id)}
                    title="Xóa"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                    </svg>
                    <span>Xóa</span>
                  </button>
                </div>

                <div className="cart-item-controls">
                  <div className="stepper">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                    >
                      -
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <span>{`${Number(item.price * item.quantity || 0).toLocaleString("vi-VN")} đ`}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="cart-total-row">
          <span>Tổng tiền:</span>
          <span className="total-price">{`${Number(totalAmount || 0).toLocaleString("vi-VN")} đ`}</span>
        </div>

        <div className="checkout-form">
          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="customerName">Họ tên khách hàng *</label>
              <input
                id="customerName"
                name="customerName"
                type="text"
                placeholder="Nguyễn Ngọc Minh Thư"
                value={customerInfo.customerName}
                onChange={onCustomerChange}
              />
            </div>

            <div className="form-field">
              <label htmlFor="customerPhone">Số điện thoại *</label>
              <input
                id="customerPhone"
                name="customerPhone"
                type="text"
                placeholder="0901234567"
                value={customerInfo.customerPhone}
                onChange={onCustomerChange}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="shippingAddress">Địa chỉ nhận hàng *</label>
            <input
              id="shippingAddress"
              name="shippingAddress"
              type="text"
              placeholder="Số nhà, đường, quận/huyện, tỉnh/TP"
              value={customerInfo.shippingAddress}
              onChange={onCustomerChange}
            />
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="paymentMethod">Thanh toán</label>
              <select
                id="paymentMethod"
                name="paymentMethod"
                value={customerInfo.paymentMethod}
                onChange={onCustomerChange}
              >
                <option value="COD">Khi nhận hàng (COD)</option>
                <option value="BANK_TRANSFER">Chuyển khoản</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="notes">Ghi chú</label>
              <input
                id="notes"
                name="notes"
                type="text"
                placeholder="Giao giờ hành chính..."
                value={customerInfo.notes}
                onChange={onCustomerChange}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn-success"
          onClick={onCreateOrder}
          disabled={loading}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 13l4 4L19 7" />
          </svg>
          <span>{loading ? "Đang xử lý đơn hàng..." : "Đặt hàng"}</span>
        </button>
      </div>
    </aside>
  );
}
