import { useEffect, useState } from "react";
import { inventoryService } from "../../services/inventoryService";
import { productService } from "../../services/productService";
import { supplierService } from "../../services/supplierService";
import { formatCurrency, formatDateTime, parseApiError } from "../../utils/formatters";

export default function InventoryManagePage() {
  const [activeTab, setActiveTab] = useState("stock");
  const [inventories, setInventories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Form kiểm kê / nhập lẻ nhanh
  const [adjustForm, setAdjustForm] = useState({ productId: "", newQuantity: "", note: "" });
  // Form lập phiếu nhập NCC
  const [receiptForm, setReceiptForm] = useState({
    supplierId: "",
    paymentMethod: "CASH",
    paidAmount: "",
    note: "",
    items: [{ productId: "", quantity: 10, unitPrice: 3000 }],
  });

  async function loadAll(filterLow = lowStockOnly) {
    try {
      setLoading(true);
      setPageError("");
      const [invRes, txRes, rcRes, prodRes, supRes] = await Promise.allSettled([
        inventoryService.getAll(filterLow ? { lowStock: true } : undefined),
        inventoryService.getTransactions(),
        inventoryService.getImportReceipts(),
        productService.getAll(),
        supplierService.getAll(),
      ]);
      if (invRes.status === "fulfilled") setInventories(invRes.value);
      if (txRes.status === "fulfilled") setTransactions(txRes.value);
      if (rcRes.status === "fulfilled") setReceipts(rcRes.value);
      if (prodRes.status === "fulfilled") setProducts(prodRes.value);
      if (supRes.status === "fulfilled") setSuppliers(supRes.value);

      if (invRes.status === "rejected") {
        setPageError("Chưa kết nối được Inventory Service (8083).");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      inventoryService.getAll(lowStockOnly ? { lowStock: true } : undefined),
      inventoryService.getTransactions(),
      inventoryService.getImportReceipts(),
      productService.getAll(),
      supplierService.getAll(),
    ]).then(([invRes, txRes, rcRes, prodRes, supRes]) => {
      if (!active) return;
      if (invRes.status === "fulfilled") setInventories(invRes.value);
      if (txRes.status === "fulfilled") setTransactions(txRes.value);
      if (rcRes.status === "fulfilled") setReceipts(rcRes.value);
      if (prodRes.status === "fulfilled") setProducts(prodRes.value);
      if (supRes.status === "fulfilled") setSuppliers(supRes.value);
      setPageError(invRes.status === "rejected" ? "Chưa kết nối được Inventory Service (8083)." : "");
      setLoading(false);
    });
    return () => { active = false; };
  }, [lowStockOnly]);

  async function handleSync() {
    try {
      setPageError("");
      const res = await inventoryService.syncFromProducts();
      setSuccessMsg(`${res.message} (thêm mới ${res.syncedCount} sản phẩm).`);
      await loadAll(lowStockOnly);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể đồng bộ tồn kho.").message);
    }
  }

  async function handleAdjustSubmit(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      const updated = await inventoryService.adjustStock({
        productId: Number(adjustForm.productId),
        newQuantity: Number(adjustForm.newQuantity),
        note: adjustForm.note.trim() || "Kiểm kê kho định kỳ",
      });
      setSuccessMsg(`Đã cập nhật tồn kho [${updated.productName}] thành ${updated.quantity}.`);
      setAdjustForm({ productId: "", newQuantity: "", note: "" });
      await loadAll(lowStockOnly);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể điều chỉnh tồn kho.").message);
    }
  }

  function handleReceiptItemChange(idx, field, val) {
    setReceiptForm((prev) => {
      const next = [...prev.items];
      const updatedItem = { ...next[idx], [field]: val };
      if (field === "productId") {
        const matched = products.find((p) => String(p.id) === String(val));
        if (matched?.importPrice) {
          updatedItem.unitPrice = matched.importPrice;
        }
      }
      next[idx] = updatedItem;
      return { ...prev, items: next };
    });
  }

  const estimatedTotal = receiptForm.items.reduce(
    (sum, it) => sum + Number(it.quantity || 0) * Number(it.unitPrice || 0),
    0
  );
  const paidVal = receiptForm.paidAmount === "" ? 0 : Number(receiptForm.paidAmount);
  const estimatedDebt = Math.max(0, estimatedTotal - paidVal);

  async function handleCreateReceipt(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      const payload = {
        supplierId: Number(receiptForm.supplierId),
        paymentMethod: receiptForm.paymentMethod,
        paidAmount: paidVal,
        note: receiptForm.note.trim() || null,
        items: receiptForm.items.map((it) => ({
          productId: Number(it.productId),
          quantity: Number(it.quantity),
          unitPrice: Number(it.unitPrice),
        })),
      };
      const created = await inventoryService.createImportReceipt(payload);
      setSuccessMsg(
        `Đã lập phiếu nhập ${created.receiptCode} từ ${created.supplierName} (tổng ${formatCurrency(created.totalAmount)}, còn nợ ${formatCurrency(created.debtAmount)}).`
      );
      setReceiptForm({
        supplierId: "",
        paymentMethod: "CASH",
        paidAmount: "",
        note: "",
        items: [{ productId: "", quantity: 10, unitPrice: 3000 }],
      });
      await loadAll(lowStockOnly);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể lập phiếu nhập hàng.").message);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Quản lý kho &amp; Nhập hàng
        </h1>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="btn-outline" onClick={handleSync}>
            Đồng bộ từ Product Service
          </button>
          <button type="button" className="btn-outline" onClick={() => loadAll(lowStockOnly)} disabled={loading}>
            Làm mới
          </button>
        </div>
      </div>

      {pageError && <div className="alert-error">{pageError}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      <div className="tab-bar">
        <button type="button" className={`tab-btn ${activeTab === "stock" ? "active" : ""}`} onClick={() => setActiveTab("stock")}>
          Tồn kho &amp; Kiểm kê ({inventories.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "receipts" ? "active" : ""}`} onClick={() => setActiveTab("receipts")}>
          Phiếu nhập hàng NCC ({receipts.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "history" ? "active" : ""}`} onClick={() => setActiveTab("history")}>
          Lịch sử xuất / nhập ({transactions.length})
        </button>
      </div>

      {activeTab === "stock" && (
        <div className="admin-two-col admin-two-col-wide">
          <section className="admin-card">
            <h2 className="admin-card-title">Điều chỉnh / Kiểm kê thực tế</h2>
            <form onSubmit={handleAdjustSubmit} className="admin-form">
              <div className="form-field">
                <label>Sản phẩm *</label>
                <select
                  value={adjustForm.productId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    const inv = inventories.find((x) => String(x.productId) === String(pid));
                    setAdjustForm({
                      ...adjustForm,
                      productId: pid,
                      newQuantity: inv ? String(inv.quantity) : "",
                    });
                  }}
                  required
                >
                  <option value="">-- Chọn sản phẩm --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} - {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Số lượng tồn thực tế *</label>
                <input
                  type="number"
                  min="0"
                  value={adjustForm.newQuantity}
                  onChange={(e) => setAdjustForm({ ...adjustForm, newQuantity: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label>Lý do kiểm kê / điều chỉnh</label>
                <input
                  type="text"
                  placeholder="Kiểm kê cuối ngày, hàng hỏng..."
                  value={adjustForm.note}
                  onChange={(e) => setAdjustForm({ ...adjustForm, note: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary">
                Lưu số lượng kiểm kê
              </button>
            </form>
          </section>

          <section className="admin-card">
            <div className="admin-toolbar">
              <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
                Bảng tồn kho hiện tại
              </h2>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.9rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={lowStockOnly}
                  onChange={(e) => setLowStockOnly(e.target.checked)}
                />
                <span>Chỉ hiện hàng sắp hết</span>
              </label>
            </div>

            <div className="table-responsive" style={{ marginTop: 12 }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã SP</th>
                    <th>Tên sản phẩm</th>
                    <th>Số lượng tồn</th>
                    <th>Ngưỡng cảnh báo</th>
                    <th>Tình trạng</th>
                    <th>Cập nhật</th>
                  </tr>
                </thead>
                <tbody>
                  {inventories.map((inv) => (
                    <tr key={inv.id}>
                      <td><strong>#{inv.productId}</strong></td>
                      <td>{inv.productName}</td>
                      <td><strong>{inv.quantity}</strong></td>
                      <td>{inv.minThreshold}</td>
                      <td>
                        <span className={`status-badge ${inv.lowStock ? "badge-cancelled" : "badge-completed"}`}>
                          {inv.lowStock ? "Sắp hết hàng" : "Đủ hàng"}
                        </span>
                      </td>
                      <td className="text-muted-cell">{formatDateTime(inv.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === "receipts" && (
        <div className="admin-two-col admin-two-col-wide">
          <section className="admin-card">
            <h2 className="admin-card-title">Lập phiếu nhập hàng từ NCC</h2>
            <form onSubmit={handleCreateReceipt} className="admin-form">
              <div className="form-field">
                <label>Nhà cung cấp *</label>
                <select
                  value={receiptForm.supplierId}
                  onChange={(e) => setReceiptForm({ ...receiptForm, supplierId: e.target.value })}
                  required
                >
                  <option value="">-- Chọn nhà cung cấp --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Chi tiết sản phẩm nhập</label>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {receiptForm.items.map((it, idx) => (
                    <div key={idx} className="form-row-3" style={{ alignItems: "center" }}>
                      <select
                        value={it.productId}
                        onChange={(e) => handleReceiptItemChange(idx, "productId", e.target.value)}
                        required
                      >
                        <option value="">-- Sản phẩm --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            #{p.id} {p.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        placeholder="SL"
                        value={it.quantity}
                        onChange={(e) => handleReceiptItemChange(idx, "quantity", e.target.value)}
                        required
                      />
                      <div style={{ display: "flex", gap: 4 }}>
                        <input
                          type="number"
                          min="100"
                          placeholder="Giá nhập"
                          value={it.unitPrice}
                          onChange={(e) => handleReceiptItemChange(idx, "unitPrice", e.target.value)}
                          required
                        />
                        {receiptForm.items.length > 1 && (
                          <button
                            type="button"
                            className="btn-sm btn-sm-delete"
                            onClick={() =>
                              setReceiptForm((prev) => ({
                                ...prev,
                                items: prev.items.filter((_, i) => i !== idx),
                              }))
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
                  onClick={() =>
                    setReceiptForm((prev) => ({
                      ...prev,
                      items: [...prev.items, { productId: "", quantity: 10, unitPrice: 3000 }],
                    }))
                  }
                >
                  + Thêm dòng sản phẩm
                </button>
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label>Phương thức trả</label>
                  <select
                    value={receiptForm.paymentMethod}
                    onChange={(e) => setReceiptForm({ ...receiptForm, paymentMethod: e.target.value })}
                  >
                    <option value="CASH">Tiền mặt</option>
                    <option value="BANK_TRANSFER">Chuyển khoản</option>
                    <option value="QR">Quét mã QR</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Đã thanh toán ngay (VNĐ)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0 (ghi nợ toàn bộ)"
                    value={receiptForm.paidAmount}
                    onChange={(e) => setReceiptForm({ ...receiptForm, paidAmount: e.target.value })}
                  />
                </div>
              </div>

              <div className="admin-detail-box" style={{ marginTop: 4 }}>
                <div>Tổng tiền nhập: <strong>{formatCurrency(estimatedTotal)}</strong></div>
                <div>Còn nợ NCC (tự gửi Debt Service qua RabbitMQ): <strong style={{ color: "var(--coral-accent)" }}>{formatCurrency(estimatedDebt)}</strong></div>
              </div>

              <div className="form-field">
                <label>Ghi chú</label>
                <input
                  type="text"
                  value={receiptForm.note}
                  onChange={(e) => setReceiptForm({ ...receiptForm, note: e.target.value })}
                />
              </div>

              <button type="submit" className="btn-primary">
                Xác nhận nhập kho &amp; lập phiếu
              </button>
            </form>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Lịch sử phiếu nhập hàng</h2>
            {receipts.length === 0 ? (
              <p className="admin-empty-text">Chưa có phiếu nhập nào.</p>
            ) : (
              <div className="table-responsive">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Mã phiếu</th>
                      <th>Nhà cung cấp</th>
                      <th>Tổng tiền</th>
                      <th>Đã trả</th>
                      <th>Còn nợ</th>
                      <th>Ngày nhập</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receipts.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.receiptCode}</strong></td>
                        <td>{r.supplierName}</td>
                        <td><strong>{formatCurrency(r.totalAmount)}</strong></td>
                        <td>{formatCurrency(r.paidAmount)}</td>
                        <td>
                          <span className={`status-badge ${Number(r.debtAmount) > 0 ? "badge-pending" : "badge-completed"}`}>
                            {formatCurrency(r.debtAmount)}
                          </span>
                        </td>
                        <td className="text-muted-cell">{formatDateTime(r.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === "history" && (
        <section className="admin-card">
          <h2 className="admin-card-title">Lịch sử xuất / nhập / điều chỉnh kho</h2>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Sản phẩm</th>
                  <th>Loại</th>
                  <th>Thay đổi</th>
                  <th>Tồn sau GD</th>
                  <th>Mã ĐH</th>
                  <th>Ghi chú</th>
                  <th>Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>#{tx.id}</td>
                    <td>{tx.productName} (#{tx.productId})</td>
                    <td>
                      <span className={`status-badge ${tx.type === "EXPORT" ? "badge-shipping" : tx.type === "IMPORT" ? "badge-completed" : "badge-pending"}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: tx.quantityChange < 0 ? "var(--coral-accent)" : "var(--sage-accent)" }}>
                        {tx.quantityChange > 0 ? `+${tx.quantityChange}` : tx.quantityChange}
                      </strong>
                    </td>
                    <td>{tx.remainingQuantity}</td>
                    <td>{tx.orderId ? `#${tx.orderId}` : "—"}</td>
                    <td>{tx.note}</td>
                    <td className="text-muted-cell">{formatDateTime(tx.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
