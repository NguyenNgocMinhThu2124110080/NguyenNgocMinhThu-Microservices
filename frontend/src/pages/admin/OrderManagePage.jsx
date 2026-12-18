import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { orderService } from "../../services/orderService";
import {
  ORDER_STATUS_OPTIONS,
  formatCurrency,
  formatDateTime,
  getAllowedNextStatuses,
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
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [keyword, setKeyword] = useState("");

  const [detailOrder, setDetailOrder] = useState(null);
  const [statusDraft, setStatusDraft] = useState("PENDING");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [editingOrderId, setEditingOrderId] = useState(null);
  const [editInitialStatus, setEditInitialStatus] = useState("PENDING");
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
      setEditInitialStatus(data.status || "PENDING");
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

  async function handleCancelDetailOrder() {
    if (!detailOrder) return;
    if (!window.confirm(`Hủy đơn hàng #${detailOrder.id} và hoàn tồn kho về hệ thống?`)) {
      return;
    }
    setPageError("");
    setSuccessMsg("");
    try {
      setUpdatingStatus(true);
      const updated = await orderService.cancel(detailOrder.id, "Quản trị viên hủy đơn");
      setDetailOrder(updated);
      setStatusDraft(updated.status);
      setSuccessMsg(`Đã hủy đơn hàng #${updated.id} và gửi yêu cầu hoàn kho.`);
      await loadOrders(statusFilter);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể hủy đơn hàng.").message);
    } finally {
      setUpdatingStatus(false);
    }
  }

  const filteredOrders = orders.filter((order) => {
    const channel = (order.orderChannel || "ONLINE").toUpperCase();
    const matchChannel = !channelFilter || channel === channelFilter;
    const q = keyword.trim().toLowerCase();
    const matchSearch =
      !q ||
      String(order.id).includes(q) ||
      String(order.customerName || "").toLowerCase().includes(q) ||
      String(order.customerPhone || "").toLowerCase().includes(q);
    return matchChannel && matchSearch;
  });

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Quản lý đơn hàng (Online &amp; POS)
        </h1>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link to="/pos" className="btn-primary">
            Mở App POS bán tại quầy →
          </Link>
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

      <section className="admin-card">
        <div className="admin-toolbar" style={{ flexWrap: "wrap", gap: 10 }}>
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

          <div className="admin-filter-row">
            <select
              className="admin-filter-select"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
            >
              <option value="">Tất cả kênh bán</option>
              <option value="ONLINE">Đơn Online</option>
              <option value="POS">Tại quầy (POS)</option>
            </select>
            <input
              type="text"
              className="admin-search-input"
              placeholder="Tìm mã ĐH, tên khách, SĐT..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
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
                            disabled={order.status === "COMPLETED" || order.status === "CANCELLED"}
                            title={
                              order.status === "COMPLETED" || order.status === "CANCELLED"
                                ? "Đơn đã hoàn thành hoặc đã hủy không được sửa"
                                : "Sửa đơn hàng"
                            }
                            onClick={() => handleStartEdit(order.id)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn-sm btn-sm-delete"
                            disabled={order.status === "COMPLETED"}
                            title={
                              order.status === "COMPLETED"
                                ? "Không được phép xóa đơn đã hoàn thành"
                                : "Xóa đơn hàng"
                            }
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
                <div>
                  <strong>Đã thu:</strong>{" "}
                  {detailOrder.paymentMethod === "COD" && detailOrder.status !== "COMPLETED"
                    ? `${formatCurrency(detailOrder.paidAmount ?? 0)} (Thu COD khi giao xong)`
                    : formatCurrency(detailOrder.paidAmount ?? detailOrder.totalAmount)}
                </div>
                <div><strong>Ngày đặt:</strong> {formatDateTime(detailOrder.orderDate)}</div>
                {detailOrder.notes && <div><strong>Ghi chú:</strong> {detailOrder.notes}</div>}
              </div>

              <form onSubmit={handleUpdateStatus} className="order-status-bar">
                <label htmlFor="order-status-select"><strong>Cập nhật trạng thái:</strong></label>
                <select
                  id="order-status-select"
                  value={statusDraft}
                  disabled={detailOrder.status === "COMPLETED" || detailOrder.status === "CANCELLED"}
                  onChange={(e) => setStatusDraft(e.target.value)}
                >
                  {ORDER_STATUS_OPTIONS.filter((opt) =>
                    getAllowedNextStatuses(detailOrder.status).includes(opt.value)
                  ).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.value})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={updatingStatus || detailOrder.status === "COMPLETED" || detailOrder.status === "CANCELLED"}
                >
                  {updatingStatus ? "Đang lưu..." : "Lưu trạng thái"}
                </button>
                {detailOrder.status !== "COMPLETED" && detailOrder.status !== "CANCELLED" && (
                  <button
                    type="button"
                    className="btn-sm btn-sm-delete"
                    style={{ padding: "8px 12px" }}
                    disabled={updatingStatus}
                    onClick={handleCancelDetailOrder}
                  >
                    Hủy &amp; Hoàn kho
                  </button>
                )}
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
                      <option value="CASH">Tiền mặt (CASH)</option>
                      <option value="BANK_TRANSFER">Chuyển khoản</option>
                      <option value="QR">Quét mã QR</option>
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
                      {ORDER_STATUS_OPTIONS.filter((opt) =>
                        getAllowedNextStatuses(editInitialStatus).includes(opt.value)
                      ).map((opt) => (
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
