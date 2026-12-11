import { useEffect, useState } from "react";
import { orderService } from "../../services/orderService";
import { productService } from "../../services/productService";
import { customerService } from "../../services/customerService";
import {
  ORDER_STATUS_OPTIONS,
  formatCurrency,
  formatDateTime,
  getOrderStatusInfo,
  parseApiError,
} from "../../utils/formatters";

const EMPTY_EDIT_FORM = {
  customerName: "",
  customerPhone: "",
  shippingAddress: "",
  paymentMethod: "COD",
  status: "PENDING",
  notes: "",
};

export default function OrderManagePage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [showPosForm, setShowPosForm] = useState(false);
  const [posForm, setPosForm] = useState({
    customerName: "Khách lẻ tại quầy",
    customerPhone: "0900000000",
    paymentMethod: "CASH",
    paidAmount: "",
    usedPoints: 0,
    notes: "Hóa đơn bán trực tiếp tại quầy",
    items: [{ productId: "", quantity: 1 }],
  });
  const [posCustomer, setPosCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [keyword, setKeyword] = useState("");

  const [detailOrder, setDetailOrder] = useState(null);
  const [statusDraft, setStatusDraft] = useState("PENDING");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [editingOrderId, setEditingOrderId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM);
  const [savingEdit, setSavingEdit] = useState(false);

  const [pageError, setPageError] = useState("");
  const [editError, setEditError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState("");

  async function loadOrders(selectedStatus = statusFilter) {
    try {
      setLoading(true);
      setPageError("");
      const params = selectedStatus ? { status: selectedStatus } : undefined;
      const data = await orderService.getAll(params);
      const sorted = [...data].sort((a, b) => Number(b.id) - Number(a.id));
      setOrders(sorted);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tải danh sách đơn hàng.").message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function initLoad() {
      try {
        const params = statusFilter ? { status: statusFilter } : undefined;
        const data = await orderService.getAll(params);
        if (active) {
          const sorted = [...data].sort((a, b) => Number(b.id) - Number(a.id));
          setOrders(sorted);
          setPageError("");
        }
      } catch (error) {
        if (active) {
          setPageError(parseApiError(error, "Không thể tải danh sách đơn hàng.").message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    initLoad();
    return () => {
      active = false;
    };
  }, [statusFilter]);

  useEffect(() => {
    productService.getAll().then(setProducts).catch(() => {});
  }, []);

  async function handleLookupPosCustomer() {
    setPosCustomer(null);
    const phone = posForm.customerPhone.trim();
    if (!phone) return;
    try {
      const c = await customerService.getByPhone(phone);
      setPosCustomer(c);
      setPosForm((prev) => ({ ...prev, customerName: c.fullName }));
    } catch {
      setPosCustomer(null);
    }
  }

  async function handleCreatePosOrder(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      const payload = {
        customerName: posForm.customerName.trim(),
        customerPhone: posForm.customerPhone.trim(),
        shippingAddress: "Mua trực tiếp tại quầy MITHORA MART",
        paymentMethod: posForm.paymentMethod,
        notes: posForm.notes.trim() || null,
        customerId: posCustomer?.id || null,
        usedPoints: Number(posForm.usedPoints || 0),
        paidAmount: posForm.paidAmount === "" ? null : Number(posForm.paidAmount),
        orderChannel: "POS",
        items: posForm.items.map((it) => ({
          productId: Number(it.productId),
          quantity: Number(it.quantity),
        })),
      };
      const created = await orderService.create(payload);
      setSuccessMsg(`Đã tạo hóa đơn tại quầy #${created.id} (${formatCurrency(created.totalAmount)}).`);
      setShowPosForm(false);
      setPosForm({
        customerName: "Khách lẻ tại quầy",
        customerPhone: "0900000000",
        paymentMethod: "CASH",
        paidAmount: "",
        usedPoints: 0,
        notes: "Hóa đơn bán trực tiếp tại quầy",
        items: [{ productId: "", quantity: 1 }],
      });
      await loadOrders(statusFilter);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tạo hóa đơn tại quầy.").message);
    }
  }

  async function handleViewDetail(id) {
    setPageError("");
    setSuccessMsg("");
    try {
      const data = await orderService.getById(id);
      setDetailOrder(data);
      setStatusDraft(data.status || "PENDING");
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tải chi tiết đơn hàng.").message);
    }
  }

  async function handleUpdateStatus(e) {
    e.preventDefault();
    if (!detailOrder) return;
    setPageError("");
    setSuccessMsg("");
    try {
      setUpdatingStatus(true);
      const updated = await orderService.updateStatus(detailOrder.id, statusDraft);
      setDetailOrder(updated);
      setSuccessMsg(`Đã cập nhật trạng thái đơn hàng #${updated.id} sang "${getOrderStatusInfo(updated.status).label}".`);
      await loadOrders(statusFilter);
    } catch (error) {
      const parsed = parseApiError(error, "Không thể cập nhật trạng thái đơn hàng.");
      setPageError(parsed.fieldErrors?.status || parsed.message);
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleStartEdit(id) {
    setEditError("");
    setFieldErrors({});
    setSuccessMsg("");
    try {
      const data = await orderService.getById(id);
      setEditingOrderId(data.id);
      setEditForm({
        customerName: data.customerName || "",
        customerPhone: data.customerPhone || "",
        shippingAddress: data.shippingAddress || "",
        paymentMethod: data.paymentMethod || "COD",
        status: data.status || "PENDING",
        notes: data.notes || "",
      });
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tải thông tin đơn hàng.").message);
    }
  }

  function handleEditChange(e) {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingOrderId) return;
    setEditError("");
    setFieldErrors({});
    setSuccessMsg("");

    const payload = {
      customerName: editForm.customerName.trim(),
      customerPhone: editForm.customerPhone.trim(),
      shippingAddress: editForm.shippingAddress.trim(),
      paymentMethod: editForm.paymentMethod,
      status: editForm.status,
      notes: editForm.notes.trim(),
    };

    try {
      setSavingEdit(true);
      const updated = await orderService.update(editingOrderId, payload);
      setSuccessMsg(`Đã cập nhật thông tin đơn hàng #${updated.id}.`);
      if (detailOrder?.id === updated.id) {
        setDetailOrder(updated);
        setStatusDraft(updated.status);
      }
      setEditingOrderId(null);
      setEditForm(EMPTY_EDIT_FORM);
      await loadOrders(statusFilter);
    } catch (error) {
      const parsed = parseApiError(error, "Không thể cập nhật đơn hàng.");
      setEditError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(order) {
    if (!window.confirm(`Bạn có chắc muốn xóa đơn hàng #${order.id} của "${order.customerName}"?`)) {
      return;
    }
    setPageError("");
    setSuccessMsg("");
    try {
      await orderService.delete(order.id);
      if (detailOrder?.id === order.id) {
        setDetailOrder(null);
      }
      if (editingOrderId === order.id) {
        setEditingOrderId(null);
      }
      setSuccessMsg(`Đã xóa đơn hàng #${order.id}.`);
      await loadOrders(statusFilter);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể xóa đơn hàng.").message);
    }
  }

  const filteredOrders = orders.filter((order) => {
    const q = keyword.trim().toLowerCase();
    if (!q) return true;
    return (
      String(order.id).includes(q) ||
      String(order.customerName || "").toLowerCase().includes(q) ||
      String(order.customerPhone || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Quản lý đơn hàng &amp; Bán tại quầy (POS)
        </h1>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowPosForm((prev) => !prev)}
          >
            {showPosForm ? "Đóng form POS" : "+ Tạo hóa đơn tại quầy (POS)"}
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => loadOrders(statusFilter)}
            disabled={loading}
          >
            Làm mới
          </button>
        </div>
      </div>

      {pageError && <div className="alert-error">{pageError}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      {showPosForm && (
        <section className="admin-card" style={{ marginBottom: 18 }}>
          <h2 className="admin-card-title">Lập hóa đơn bán hàng tại quầy (POS)</h2>
          <form onSubmit={handleCreatePosOrder} className="admin-form">
            <div className="form-row-3">
              <div className="form-field">
                <label>SĐT khách hàng (tra cứu tích điểm)</label>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    type="text"
                    value={posForm.customerPhone}
                    onChange={(e) => setPosForm({ ...posForm, customerPhone: e.target.value })}
                    style={{ flex: 1 }}
                  />
                  <button type="button" className="btn-outline" onClick={handleLookupPosCustomer}>Tìm</button>
                </div>
                {posCustomer && (
                  <span style={{ fontSize: "0.8rem", color: "var(--sage-accent)", fontWeight: 700 }}>
                    {posCustomer.tier} • Hiện có {posCustomer.points} điểm
                  </span>
                )}
              </div>
              <div className="form-field">
                <label>Tên khách hàng *</label>
                <input
                  type="text"
                  value={posForm.customerName}
                  onChange={(e) => setPosForm({ ...posForm, customerName: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label>Phương thức thanh toán</label>
                <select
                  value={posForm.paymentMethod}
                  onChange={(e) => setPosForm({ ...posForm, paymentMethod: e.target.value })}
                >
                  <option value="CASH">Tiền mặt tại quầy</option>
                  <option value="QR">Quét mã QR</option>
                  <option value="BANK_TRANSFER">Chuyển khoản</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label>Sản phẩm mua *</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {posForm.items.map((it, idx) => (
                  <div key={idx} className="form-row-2" style={{ alignItems: "center" }}>
                    <select
                      value={it.productId}
                      onChange={(e) => {
                        const next = [...posForm.items];
                        next[idx] = { ...next[idx], productId: e.target.value };
                        setPosForm({ ...posForm, items: next });
                      }}
                      required
                    >
                      <option value="">-- Chọn sản phẩm --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          #{p.id} {p.name} ({formatCurrency(p.price)})
                        </option>
                      ))}
                    </select>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) => {
                          const next = [...posForm.items];
                          next[idx] = { ...next[idx], quantity: e.target.value };
                          setPosForm({ ...posForm, items: next });
                        }}
                        required
                      />
                      {posForm.items.length > 1 && (
                        <button
                          type="button"
                          className="btn-sm btn-sm-delete"
                          onClick={() =>
                            setPosForm({
                              ...posForm,
                              items: posForm.items.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          X
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="btn-outline"
                style={{ marginTop: 8, width: "fit-content" }}
                onClick={() => setPosForm({ ...posForm, items: [...posForm.items, { productId: "", quantity: 1 }] })}
              >
                + Thêm sản phẩm
              </button>
            </div>

            <div className="form-row-3">
              <div className="form-field">
                <label>Đổi điểm thưởng</label>
                <input
                  type="number"
                  min="0"
                  max={posCustomer ? posCustomer.points : 0}
                  value={posForm.usedPoints}
                  onChange={(e) => setPosForm({ ...posForm, usedPoints: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Số tiền thu ngay (trống = thu đủ)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="Nhập 0 để ghi nợ..."
                  value={posForm.paidAmount}
                  onChange={(e) => setPosForm({ ...posForm, paidAmount: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Ghi chú</label>
                <input
                  type="text"
                  value={posForm.notes}
                  onChange={(e) => setPosForm({ ...posForm, notes: e.target.value })}
                />
              </div>
            </div>

            <button type="submit" className="btn-success">Xuất hóa đơn tại quầy</button>
          </form>
        </section>
      )}

      <section className="admin-card">
        <div className="admin-toolbar" style={{ flexWrap: "wrap" }}>
          <div className="category-chips" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={statusFilter === "" ? "chip active" : "chip"}
              onClick={() => setStatusFilter("")}
            >
              Tất cả
            </button>
            {ORDER_STATUS_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.value}
                className={statusFilter === opt.value ? "chip active" : "chip"}
                onClick={() => setStatusFilter(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            className="admin-search-input"
            placeholder="Tìm mã ĐH, tên khách, SĐT..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>

        {loading ? (
          <p className="admin-empty-text">Đang tải danh sách đơn hàng...</p>
        ) : filteredOrders.length === 0 ? (
          <p className="admin-empty-text">Không có đơn hàng nào.</p>
        ) : (
          <div className="table-responsive" style={{ marginTop: 14 }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã ĐH</th>
                  <th>Khách hàng</th>
                  <th>Số điện thoại</th>
                  <th>Thanh toán</th>
                  <th>Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th>Ngày đặt</th>
                  <th style={{ width: 215 }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const statusInfo = getOrderStatusInfo(order.status);
                  return (
                    <tr key={order.id}>
                      <td><strong>#{order.id}</strong></td>
                      <td>
                        <div><strong>{order.customerName}</strong></div>
                        <div className="text-muted-cell" style={{ fontSize: "0.8rem" }}>
                          {order.shippingAddress}
                        </div>
                      </td>
                      <td>{order.customerPhone}</td>
                      <td>
                        <span className="tag tag-ivory">{order.paymentMethod || "COD"}</span>
                      </td>
                      <td>
                        <strong style={{ color: "var(--coral-accent)" }}>
                          {formatCurrency(order.totalAmount)}
                        </strong>
                      </td>
                      <td>
                        <span className={`status-badge ${statusInfo.badgeClass}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="text-muted-cell">{formatDateTime(order.orderDate)}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-sm btn-sm-info"
                            onClick={() => handleViewDetail(order.id)}
                          >
                            Chi tiết
                          </button>
                          <button
                            type="button"
                            className="btn-sm btn-sm-edit"
                            onClick={() => handleStartEdit(order.id)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn-sm btn-sm-delete"
                            onClick={() => handleDelete(order)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {(detailOrder || editingOrderId) && (
        <div className="admin-two-col" style={{ marginTop: 20 }}>
          {detailOrder && (
            <section className="admin-card">
              <div className="admin-toolbar">
                <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
                  Chi tiết đơn hàng #{detailOrder.id}
                </h2>
                <button
                  type="button"
                  className="btn-text-close"
                  onClick={() => setDetailOrder(null)}
                >
                  Đóng
                </button>
              </div>

              <div className="order-detail-meta">
                <div><strong>Khách hàng:</strong> {detailOrder.customerName}</div>
                <div><strong>Số điện thoại:</strong> {detailOrder.customerPhone}</div>
                <div><strong>Địa chỉ nhận:</strong> {detailOrder.shippingAddress}</div>
                <div><strong>Kênh bán / Thanh toán:</strong> {detailOrder.orderChannel || "ONLINE"} • {detailOrder.paymentMethod}</div>
                {Number(detailOrder.discountAmount || 0) > 0 && (
                  <div><strong>Giảm giá ({detailOrder.usedPoints || 0} điểm):</strong> -{formatCurrency(detailOrder.discountAmount)}</div>
                )}
                <div><strong>Đã thu trước:</strong> {formatCurrency(detailOrder.paidAmount ?? detailOrder.totalAmount)}</div>
                <div><strong>Ngày đặt:</strong> {formatDateTime(detailOrder.orderDate)}</div>
                {detailOrder.notes && <div><strong>Ghi chú:</strong> {detailOrder.notes}</div>}
              </div>

              <form onSubmit={handleUpdateStatus} className="order-status-bar">
                <label htmlFor="order-status-select"><strong>Cập nhật trạng thái:</strong></label>
                <select
                  id="order-status-select"
                  value={statusDraft}
                  onChange={(e) => setStatusDraft(e.target.value)}
                >
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.value})
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn-primary" disabled={updatingStatus}>
                  {updatingStatus ? "Đang lưu..." : "Lưu trạng thái"}
                </button>
              </form>

              <table className="order-table" style={{ marginBottom: 10 }}>
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Đơn giá</th>
                    <th>SL</th>
                    <th>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {detailOrder.items?.map((item) => (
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
                <span className="total-price">{formatCurrency(detailOrder.totalAmount)}</span>
              </div>
            </section>
          )}

          {editingOrderId && (
            <section className="admin-card">
              <div className="admin-toolbar">
                <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
                  Sửa thông tin đơn #{editingOrderId}
                </h2>
                <button
                  type="button"
                  className="btn-text-close"
                  onClick={() => {
                    setEditingOrderId(null);
                    setEditError("");
                    setFieldErrors({});
                  }}
                >
                  Đóng
                </button>
              </div>

              {editError && <div className="alert-error">{editError}</div>}

              <form onSubmit={handleSaveEdit} noValidate className="admin-form">
                <div className="form-row-2">
                  <div className="form-field">
                    <label htmlFor="edit-customerName">Họ tên khách hàng *</label>
                    <input
                      id="edit-customerName"
                      name="customerName"
                      type="text"
                      value={editForm.customerName}
                      onChange={handleEditChange}
                      className={fieldErrors.customerName ? "input-invalid" : ""}
                    />
                    {fieldErrors.customerName && (
                      <span className="field-error">{fieldErrors.customerName}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="edit-customerPhone">Số điện thoại *</label>
                    <input
                      id="edit-customerPhone"
                      name="customerPhone"
                      type="text"
                      value={editForm.customerPhone}
                      onChange={handleEditChange}
                      className={fieldErrors.customerPhone ? "input-invalid" : ""}
                    />
                    {fieldErrors.customerPhone && (
                      <span className="field-error">{fieldErrors.customerPhone}</span>
                    )}
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="edit-shippingAddress">Địa chỉ giao hàng *</label>
                  <input
                    id="edit-shippingAddress"
                    name="shippingAddress"
                    type="text"
                    value={editForm.shippingAddress}
                    onChange={handleEditChange}
                    className={fieldErrors.shippingAddress ? "input-invalid" : ""}
                  />
                  {fieldErrors.shippingAddress && (
                    <span className="field-error">{fieldErrors.shippingAddress}</span>
                  )}
                </div>

                <div className="form-row-2">
                  <div className="form-field">
                    <label htmlFor="edit-paymentMethod">Phương thức thanh toán</label>
                    <select
                      id="edit-paymentMethod"
                      name="paymentMethod"
                      value={editForm.paymentMethod}
                      onChange={handleEditChange}
                    >
                      <option value="COD">Khi nhận hàng (COD)</option>
                      <option value="BANK_TRANSFER">Chuyển khoản</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="edit-status">Trạng thái đơn</label>
                    <select
                      id="edit-status"
                      name="status"
                      value={editForm.status}
                      onChange={handleEditChange}
                    >
                      {ORDER_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="edit-notes">Ghi chú</label>
                  <textarea
                    id="edit-notes"
                    name="notes"
                    rows={2}
                    value={editForm.notes}
                    onChange={handleEditChange}
                    className={fieldErrors.notes ? "input-invalid" : ""}
                  />
                  {fieldErrors.notes && <span className="field-error">{fieldErrors.notes}</span>}
                </div>

                <div className="admin-form-actions">
                  <button type="submit" className="btn-primary" disabled={savingEdit}>
                    {savingEdit ? "Đang lưu..." : "Lưu thông tin đơn hàng"}
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setEditingOrderId(null)}
                  >
                    Hủy
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
