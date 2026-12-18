import { useEffect, useState } from "react";
import { paymentDebtService } from "../../services/paymentDebtService";
import { formatCurrency, formatDateTime, parseApiError } from "../../utils/formatters";

export default function PaymentDebtManagePage() {
  const [activeTab, setActiveTab] = useState("payments");
  const [summary, setSummary] = useState(null);
  const [payments, setPayments] = useState([]);
  const [customerDebts, setCustomerDebts] = useState([]);
  const [supplierDebts, setSupplierDebts] = useState([]);

  const [manualForm, setManualForm] = useState({
    direction: "IN",
    category: "SALE_RECEIPT",
    method: "CASH",
    amount: "",
    partnerName: "",
    partnerPhone: "",
    note: "",
  });

  const [qrPreviewTx, setQrPreviewTx] = useState(null);
  const [payDraft, setPayDraft] = useState({ id: null, type: null, maxAmount: 0, amount: "", method: "CASH", note: "" });
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  async function loadAll() {
    try {
      setLoading(true);
      setPageError("");
      const [sumRes, payRes, cdRes, sdRes] = await Promise.allSettled([
        paymentDebtService.getSummary(),
        paymentDebtService.getAllPayments(),
        paymentDebtService.getCustomerDebts(),
        paymentDebtService.getSupplierDebts(),
      ]);
      if (sumRes.status === "fulfilled") setSummary(sumRes.value);
      if (payRes.status === "fulfilled") setPayments(payRes.value);
      if (cdRes.status === "fulfilled") setCustomerDebts(cdRes.value);
      if (sdRes.status === "fulfilled") setSupplierDebts(sdRes.value);
      if (payRes.status === "rejected") {
        setPageError("Chưa kết nối được Payment & Debt Service (8085).");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      paymentDebtService.getSummary(),
      paymentDebtService.getAllPayments(),
      paymentDebtService.getCustomerDebts(),
      paymentDebtService.getSupplierDebts(),
    ]).then(([sumRes, payRes, cdRes, sdRes]) => {
      if (!active) return;
      if (sumRes.status === "fulfilled") setSummary(sumRes.value);
      if (payRes.status === "fulfilled") setPayments(payRes.value);
      if (cdRes.status === "fulfilled") setCustomerDebts(cdRes.value);
      if (sdRes.status === "fulfilled") setSupplierDebts(sdRes.value);
      setPageError(payRes.status === "rejected" ? "Chưa kết nối được Payment & Debt Service (8085)." : "");
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function handleCreatePayment(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      const created = await paymentDebtService.createPayment({
        ...manualForm,
        amount: Number(manualForm.amount),
      });
      setSuccessMsg(`Đã tạo giao dịch ${created.transactionCode}.`);
      setManualForm({
        direction: "IN",
        category: "SALE_RECEIPT",
        method: "CASH",
        amount: "",
        partnerName: "",
        partnerPhone: "",
        note: "",
      });
      if (created.qrPayload) setQrPreviewTx(created);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tạo giao dịch.").message);
    }
  }

  async function handleConfirm(tx) {
    try {
      setPageError("");
      await paymentDebtService.confirmPayment(tx.id);
      setSuccessMsg(`Đã xác nhận giao dịch ${tx.transactionCode}.`);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể xác nhận giao dịch.").message);
    }
  }

  async function handleRefund(tx) {
    if (!window.confirm(`Xác nhận hoàn tiền ${formatCurrency(tx.amount)} cho ${tx.transactionCode}?`)) return;
    try {
      setPageError("");
      await paymentDebtService.refundPayment(tx.id);
      setSuccessMsg(`Đã lập phiếu hoàn tiền cho ${tx.transactionCode}.`);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể hoàn tiền.").message);
    }
  }

  async function handlePayDebtSubmit(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      const payload = {
        amount: Number(payDraft.amount),
        method: payDraft.method,
        note: payDraft.note.trim() || null,
      };
      if (payDraft.type === "customer") {
        await paymentDebtService.payCustomerDebt(payDraft.id, payload);
        setSuccessMsg("Đã thu công nợ khách hàng thành công.");
      } else {
        await paymentDebtService.paySupplierDebt(payDraft.id, payload);
        setSuccessMsg("Đã thanh toán công nợ nhà cung cấp thành công.");
      }
      setPayDraft({ id: null, type: null, maxAmount: 0, amount: "", method: "CASH", note: "" });
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể thanh toán công nợ.").message);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Thanh toán &amp; Công nợ
        </h1>
        <button type="button" className="btn-outline" onClick={loadAll} disabled={loading}>
          Làm mới
        </button>
      </div>

      {pageError && <div className="alert-error">{pageError}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      {summary && (
        <div className="stat-grid" style={{ marginBottom: 18 }}>
          <div className="stat-card">
            <div className="stat-label">Tổng thu đã xác nhận</div>
            <div className="stat-value" style={{ color: "var(--sage-accent)", fontSize: "1.35rem" }}>
              {formatCurrency(summary.totalIncome)}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Tổng chi đã xác nhận</div>
            <div className="stat-value" style={{ color: "var(--coral-accent)", fontSize: "1.35rem" }}>
              {formatCurrency(summary.totalExpense)}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Công nợ phải thu (KH)</div>
            <div className="stat-value" style={{ fontSize: "1.35rem" }}>
              {formatCurrency(summary.totalCustomerReceivable)}
            </div>
            <span className="stat-hint">{summary.openCustomerDebts} khoản đang nợ</span>
          </div>
          <div className="stat-card">
            <div className="stat-label">Công nợ phải trả (NCC)</div>
            <div className="stat-value" style={{ fontSize: "1.35rem" }}>
              {formatCurrency(summary.totalSupplierPayable)}
            </div>
            <span className="stat-hint">{summary.openSupplierDebts} phiếu đang nợ</span>
          </div>
        </div>
      )}

      <div className="tab-bar">
        <button type="button" className={`tab-btn ${activeTab === "payments" ? "active" : ""}`} onClick={() => setActiveTab("payments")}>
          Giao dịch Thu / Chi ({payments.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "customerDebts" ? "active" : ""}`} onClick={() => setActiveTab("customerDebts")}>
          Công nợ Khách hàng ({customerDebts.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "supplierDebts" ? "active" : ""}`} onClick={() => setActiveTab("supplierDebts")}>
          Công nợ Nhà cung cấp ({supplierDebts.length})
        </button>
      </div>

      {activeTab === "payments" && (
        <div className="admin-two-col admin-two-col-wide">
          <section className="admin-card">
            <h2 className="admin-card-title">Lập phiếu thu / chi</h2>
            <form onSubmit={handleCreatePayment} className="admin-form">
              <div className="form-row-2">
                <div className="form-field">
                  <label>Loại dòng tiền</label>
                  <select value={manualForm.direction} onChange={(e) => setManualForm({ ...manualForm, direction: e.target.value })}>
                    <option value="IN">Thu tiền (IN)</option>
                    <option value="OUT">Chi tiền (OUT)</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Phương thức</label>
                  <select value={manualForm.method} onChange={(e) => setManualForm({ ...manualForm, method: e.target.value })}>
                    <option value="CASH">Tiền mặt</option>
                    <option value="BANK_TRANSFER">Chuyển khoản</option>
                    <option value="QR">Quét mã QR</option>
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label>Số tiền (VNĐ) *</label>
                <input
                  type="number"
                  min="100"
                  value={manualForm.amount}
                  onChange={(e) => setManualForm({ ...manualForm, amount: e.target.value })}
                  required
                />
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label>Đối tác (KH / NCC)</label>
                  <input
                    type="text"
                    value={manualForm.partnerName}
                    onChange={(e) => setManualForm({ ...manualForm, partnerName: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>SĐT liên hệ</label>
                  <input
                    type="text"
                    value={manualForm.partnerPhone}
                    onChange={(e) => setManualForm({ ...manualForm, partnerPhone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-field">
                <label>Nội dung / Ghi chú</label>
                <input
                  type="text"
                  value={manualForm.note}
                  onChange={(e) => setManualForm({ ...manualForm, note: e.target.value })}
                />
              </div>

              <button type="submit" className="btn-primary">Ghi nhận giao dịch</button>
            </form>

            {qrPreviewTx && (
              <div className="qr-box" style={{ marginTop: 16 }}>
                <strong>Mã QR thanh toán — {qrPreviewTx.transactionCode}</strong>
                <div>Số tiền: <strong>{formatCurrency(qrPreviewTx.amount)}</strong></div>
                <div>Ngân hàng: MB Bank • STK: <strong>0901234567</strong> • MITHORA MART</div>
                {qrPreviewTx.qrPayload && (
                  <img
                    src={qrPreviewTx.qrPayload}
                    alt="QR thanh toán"
                    style={{ maxWidth: 200, borderRadius: 10, border: "1px solid var(--border-soft)", marginTop: 8 }}
                  />
                )}
                <button type="button" className="btn-text-close" onClick={() => setQrPreviewTx(null)}>Đóng QR</button>
              </div>
            )}
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Lịch sử giao dịch thanh toán</h2>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã GD</th>
                    <th>Thu/Chi</th>
                    <th>Loại / Hình thức</th>
                    <th>Số tiền</th>
                    <th>Đối tác</th>
                    <th>Trạng thái</th>
                    <th style={{ width: 175 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((tx) => (
                    <tr key={tx.id}>
                      <td>
                        <div><strong>{tx.transactionCode}</strong></div>
                        <div className="text-muted-cell" style={{ fontSize: "0.78rem" }}>{formatDateTime(tx.createdAt)}</div>
                      </td>
                      <td>
                        <span className={`status-badge ${tx.direction === "IN" ? "badge-completed" : "badge-cancelled"}`}>
                          {tx.direction === "IN" ? "THU (+)" : "CHI (-)"}
                        </span>
                      </td>
                      <td>
                        <div>{tx.category}</div>
                        <div className="text-muted-cell" style={{ fontSize: "0.8rem" }}>{tx.method}</div>
                      </td>
                      <td><strong>{formatCurrency(tx.amount)}</strong></td>
                      <td>{tx.partnerName || "—"}</td>
                      <td>
                        <span className={`status-badge ${tx.status === "CONFIRMED" ? "badge-completed" : tx.status === "PENDING" ? "badge-pending" : "badge-cancelled"}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          {tx.status === "PENDING" && (
                            <button type="button" className="btn-sm btn-sm-info" onClick={() => handleConfirm(tx)}>
                              Xác nhận
                            </button>
                          )}
                          {tx.qrPayload && (
                            <button type="button" className="btn-sm btn-sm-edit" onClick={() => setQrPreviewTx(tx)}>
                              QR
                            </button>
                          )}
                          {tx.direction === "IN" && tx.status === "CONFIRMED" && (
                            <button type="button" className="btn-sm btn-sm-delete" onClick={() => handleRefund(tx)}>
                              Hoàn
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {(activeTab === "customerDebts" || activeTab === "supplierDebts") && (
        <div className="admin-page" style={{ gap: 16 }}>
          {payDraft.id && (
            <section className="admin-card">
              <h2 className="admin-card-title">
                Thanh toán công nợ #{payDraft.id} ({payDraft.type === "customer" ? "Thu nợ khách hàng" : "Trả nợ nhà cung cấp"})
              </h2>
              <form onSubmit={handlePayDebtSubmit} className="form-row-3" style={{ alignItems: "end" }}>
                <div className="form-field">
                  <label>Số tiền (tối đa {formatCurrency(payDraft.maxAmount)})</label>
                  <input
                    type="number"
                    min="100"
                    max={payDraft.maxAmount}
                    value={payDraft.amount}
                    onChange={(e) => setPayDraft({ ...payDraft, amount: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Phương thức</label>
                  <select value={payDraft.method} onChange={(e) => setPayDraft({ ...payDraft, method: e.target.value })}>
                    <option value="CASH">Tiền mặt</option>
                    <option value="BANK_TRANSFER">Chuyển khoản</option>
                    <option value="QR">QR</option>
                  </select>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="submit" className="btn-primary">Xác nhận thanh toán</button>
                  <button type="button" className="btn-outline" onClick={() => setPayDraft({ id: null, type: null, maxAmount: 0, amount: "", method: "CASH", note: "" })}>Hủy</button>
                </div>
              </form>
            </section>
          )}

          {activeTab === "customerDebts" && (
            <section className="admin-card">
              <h2 className="admin-card-title">Công nợ phải thu khách hàng</h2>
              <div className="table-responsive">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Đơn hàng</th>
                      <th>Khách hàng</th>
                      <th>Tổng đơn</th>
                      <th>Đã thu</th>
                      <th>Còn nợ</th>
                      <th>Hạn trả</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customerDebts.map((d) => (
                      <tr key={d.id}>
                        <td><strong>#{d.orderId}</strong></td>
                        <td>{d.customerName} ({d.customerPhone || "—"})</td>
                        <td>{formatCurrency(d.totalAmount)}</td>
                        <td>{formatCurrency(d.paidAmount)}</td>
                        <td><strong style={{ color: "var(--coral-accent)" }}>{formatCurrency(d.remainingAmount)}</strong></td>
                        <td>{d.dueDate}</td>
                        <td>
                          <span className={`status-badge ${d.status === "PAID" ? "badge-completed" : d.status === "PARTIAL" ? "badge-pending" : "badge-cancelled"}`}>
                            {d.status}
                          </span>
                        </td>
                        <td>
                          {d.status !== "PAID" && (
                            <button
                              type="button"
                              className="btn-sm btn-sm-info"
                              onClick={() =>
                                setPayDraft({
                                  id: d.id,
                                  type: "customer",
                                  maxAmount: Number(d.remainingAmount),
                                  amount: String(d.remainingAmount),
                                  method: "CASH",
                                  note: `Thu nợ đơn #${d.orderId}`,
                                })
                              }
                            >
                              Thu nợ
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === "supplierDebts" && (
            <section className="admin-card">
              <h2 className="admin-card-title">Công nợ phải trả nhà cung cấp</h2>
              <div className="table-responsive">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Phiếu nhập</th>
                      <th>Nhà cung cấp</th>
                      <th>Tổng tiền</th>
                      <th>Đã trả</th>
                      <th>Còn nợ</th>
                      <th>Hạn trả</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supplierDebts.map((d) => (
                      <tr key={d.id}>
                        <td><strong>{d.receiptCode || `#${d.importReceiptId}`}</strong></td>
                        <td>{d.supplierName}</td>
                        <td>{formatCurrency(d.totalAmount)}</td>
                        <td>{formatCurrency(d.paidAmount)}</td>
                        <td><strong style={{ color: "var(--coral-accent)" }}>{formatCurrency(d.remainingAmount)}</strong></td>
                        <td>{d.dueDate}</td>
                        <td>
                          <span className={`status-badge ${d.status === "PAID" ? "badge-completed" : d.status === "PARTIAL" ? "badge-pending" : "badge-cancelled"}`}>
                            {d.status}
                          </span>
                        </td>
                        <td>
                          {d.status !== "PAID" && (
                            <button
                              type="button"
                              className="btn-sm btn-sm-edit"
                              onClick={() =>
                                setPayDraft({
                                  id: d.id,
                                  type: "supplier",
                                  maxAmount: Number(d.remainingAmount),
                                  amount: String(d.remainingAmount),
                                  method: "BANK_TRANSFER",
                                  note: `Trả nợ NCC phiếu ${d.receiptCode}`,
                                })
                              }
                            >
                              Trả nợ NCC
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
