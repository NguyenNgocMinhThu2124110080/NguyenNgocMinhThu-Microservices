import { useEffect, useState } from "react";
import { customerService } from "../../services/customerService";
import { formatCurrency, formatDateTime, parseApiError } from "../../utils/formatters";

const EMPTY_FORM = { fullName: "", phone: "", email: "", address: "", active: "true" };

export default function CustomerManagePage() {
  const [activeTab, setActiveTab] = useState("list");
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [ruleForm, setRuleForm] = useState({
    earnUnitAmount: 10000,
    earnPointsPerUnit: 1,
    redeemValuePerPoint: 1000,
    minRedeemPoints: 1,
  });

  const [keyword, setKeyword] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [adjustForm, setAdjustForm] = useState({ customerId: "", pointsChange: "", note: "" });

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  async function loadAll(search = "") {
    try {
      setLoading(true);
      setPageError("");
      const [custRes, ruleRes, txRes] = await Promise.allSettled([
        customerService.getAll(search),
        customerService.getPointRules(),
        customerService.getTransactions(),
      ]);
      if (custRes.status === "fulfilled") setCustomers(custRes.value);
      if (ruleRes.status === "fulfilled") setRuleForm(ruleRes.value);
      if (txRes.status === "fulfilled") setTransactions(txRes.value);
      if (custRes.status === "rejected") setPageError("Chưa kết nối được Customer Service (8084).");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      customerService.getAll(),
      customerService.getPointRules(),
      customerService.getTransactions(),
    ]).then(([custRes, ruleRes, txRes]) => {
      if (!active) return;
      if (custRes.status === "fulfilled") setCustomers(custRes.value);
      if (ruleRes.status === "fulfilled") setRuleForm(ruleRes.value);
      if (txRes.status === "fulfilled") setTransactions(txRes.value);
      setPageError(custRes.status === "rejected" ? "Chưa kết nối được Customer Service (8084)." : "");
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function handleSubmitCustomer(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || null,
        address: formData.address.trim() || null,
        active: formData.active === "true",
      };
      if (editingId) {
        const updated = await customerService.update(editingId, payload);
        setSuccessMsg(`Đã cập nhật khách hàng "${updated.fullName}".`);
      } else {
        const created = await customerService.create(payload);
        setSuccessMsg(`Đã thêm khách hàng "${created.fullName}".`);
      }
      setEditingId(null);
      setFormData(EMPTY_FORM);
      await loadAll(keyword);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể lưu khách hàng.").message);
    }
  }

  async function handleDeleteCustomer(item) {
    if (!window.confirm(`Xóa khách hàng "${item.fullName}"?`)) return;
    try {
      await customerService.delete(item.id);
      setSuccessMsg(`Đã xóa khách hàng #${item.id}.`);
      await loadAll(keyword);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể xóa khách hàng.").message);
    }
  }

  async function handleSaveRule(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      const saved = await customerService.updatePointRules({
        earnUnitAmount: Number(ruleForm.earnUnitAmount),
        earnPointsPerUnit: Number(ruleForm.earnPointsPerUnit),
        redeemValuePerPoint: Number(ruleForm.redeemValuePerPoint),
        minRedeemPoints: Number(ruleForm.minRedeemPoints),
      });
      setRuleForm(saved);
      setSuccessMsg("Đã cập nhật quy tắc tích điểm và đổi điểm.");
    } catch (error) {
      setPageError(parseApiError(error, "Không thể lưu quy tắc điểm.").message);
    }
  }

  async function handleAdjustPoints(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      const updated = await customerService.adjustPoints({
        customerId: Number(adjustForm.customerId),
        pointsChange: Number(adjustForm.pointsChange),
        note: adjustForm.note.trim() || "Điều chỉnh điểm bởi quản lý",
      });
      setSuccessMsg(`Đã cập nhật điểm của "${updated.fullName}" -> còn ${updated.points} điểm.`);
      setAdjustForm({ customerId: "", pointsChange: "", note: "" });
      await loadAll(keyword);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể điều chỉnh điểm.").message);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Khách hàng &amp; Tích điểm thưởng
        </h1>
        <button type="button" className="btn-outline" onClick={() => loadAll(keyword)} disabled={loading}>
          Làm mới
        </button>
      </div>

      {pageError && <div className="alert-error">{pageError}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      <div className="tab-bar">
        <button type="button" className={`tab-btn ${activeTab === "list" ? "active" : ""}`} onClick={() => setActiveTab("list")}>
          Khách hàng ({customers.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "rules" ? "active" : ""}`} onClick={() => setActiveTab("rules")}>
          Quy tắc &amp; Điều chỉnh điểm
        </button>
        <button type="button" className={`tab-btn ${activeTab === "history" ? "active" : ""}`} onClick={() => setActiveTab("history")}>
          Lịch sử cộng / trừ điểm ({transactions.length})
        </button>
      </div>

      {activeTab === "list" && (
        <div className="admin-two-col admin-two-col-wide">
          <section className="admin-card">
            <h2 className="admin-card-title">
              {editingId ? `Cập nhật KH #${editingId}` : "Thêm khách hàng mới"}
            </h2>
            <form onSubmit={handleSubmitCustomer} className="admin-form">
              <div className="form-field">
                <label>Họ tên *</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  required
                />
              </div>
              <div className="form-row-2">
                <div className="form-field">
                  <label>Số điện thoại *</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-field">
                <label>Địa chỉ</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
              <div className="admin-form-actions">
                <button type="submit" className="btn-primary">
                  {editingId ? "Lưu thay đổi" : "Thêm khách hàng"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      setEditingId(null);
                      setFormData(EMPTY_FORM);
                    }}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="admin-card">
            <div className="admin-toolbar" style={{ flexWrap: "wrap" }}>
              <h2 className="admin-card-title" style={{ marginBottom: 0 }}>Danh sách thành viên</h2>
              <div className="admin-filter-row">
                <input
                  type="text"
                  className="admin-search-input"
                  placeholder="Tìm tên hoặc SĐT..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
                <button type="button" className="btn-outline" onClick={() => loadAll(keyword)}>Tìm</button>
              </div>
            </div>

            <div className="table-responsive" style={{ marginTop: 12 }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Khách hàng</th>
                    <th>Hạng</th>
                    <th>Điểm thưởng</th>
                    <th>Tổng chi tiêu</th>
                    <th style={{ width: 140 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td>#{c.id}</td>
                      <td>
                        <div><strong>{c.fullName}</strong></div>
                        <div className="text-muted-cell" style={{ fontSize: "0.8rem" }}>{c.phone} {c.address ? `• ${c.address}` : ""}</div>
                      </td>
                      <td><span className="status-badge badge-confirmed">{c.tier}</span></td>
                      <td><strong style={{ color: "var(--sage-accent)" }}>{c.points} điểm</strong></td>
                      <td>{formatCurrency(c.totalSpent)}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-sm btn-sm-edit"
                            onClick={() => {
                              setEditingId(c.id);
                              setFormData({
                                fullName: c.fullName || "",
                                phone: c.phone || "",
                                email: c.email || "",
                                address: c.address || "",
                                active: c.active === false ? "false" : "true",
                              });
                            }}
                          >
                            Sửa
                          </button>
                          <button type="button" className="btn-sm btn-sm-delete" onClick={() => handleDeleteCustomer(c)}>
                            Xóa
                          </button>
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

      {activeTab === "rules" && (
        <div className="admin-two-col">
          <section className="admin-card">
            <h2 className="admin-card-title">Thiết lập quy tắc tích &amp; đổi điểm</h2>
            <form onSubmit={handleSaveRule} className="admin-form">
              <div className="form-row-2">
                <div className="form-field">
                  <label>Mức chi tiêu (VNĐ)</label>
                  <input
                    type="number"
                    value={ruleForm.earnUnitAmount}
                    onChange={(e) => setRuleForm({ ...ruleForm, earnUnitAmount: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Số điểm thưởng nhận được</label>
                  <input
                    type="number"
                    value={ruleForm.earnPointsPerUnit}
                    onChange={(e) => setRuleForm({ ...ruleForm, earnPointsPerUnit: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-row-2">
                <div className="form-field">
                  <label>1 điểm đổi được giảm (VNĐ)</label>
                  <input
                    type="number"
                    value={ruleForm.redeemValuePerPoint}
                    onChange={(e) => setRuleForm({ ...ruleForm, redeemValuePerPoint: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Số điểm tối thiểu khi đổi</label>
                  <input
                    type="number"
                    value={ruleForm.minRedeemPoints}
                    onChange={(e) => setRuleForm({ ...ruleForm, minRedeemPoints: e.target.value })}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary">Lưu quy tắc điểm</button>
            </form>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Cộng / trừ điểm thủ công</h2>
            <form onSubmit={handleAdjustPoints} className="admin-form">
              <div className="form-field">
                <label>Chọn khách hàng *</label>
                <select
                  value={adjustForm.customerId}
                  onChange={(e) => setAdjustForm({ ...adjustForm, customerId: e.target.value })}
                  required
                >
                  <option value="">-- Chọn khách hàng --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.phone}) — hiện có {c.points} điểm
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Số điểm cộng / trừ (nhập số âm để trừ)</label>
                <input
                  type="number"
                  placeholder="Ví dụ: 20 hoặc -10"
                  value={adjustForm.pointsChange}
                  onChange={(e) => setAdjustForm({ ...adjustForm, pointsChange: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label>Lý do</label>
                <input
                  type="text"
                  value={adjustForm.note}
                  onChange={(e) => setAdjustForm({ ...adjustForm, note: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary">Cập nhật điểm</button>
            </form>
          </section>
        </div>
      )}

      {activeTab === "history" && (
        <section className="admin-card">
          <h2 className="admin-card-title">Lịch sử cộng / trừ điểm thưởng</h2>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Khách hàng</th>
                  <th>Loại</th>
                  <th>Thay đổi điểm</th>
                  <th>Số dư sau</th>
                  <th>Đơn hàng</th>
                  <th>Ghi chú</th>
                  <th>Thời gian</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>#{tx.id}</td>
                    <td>{tx.customerName} (#{tx.customerId})</td>
                    <td>
                      <span className={`status-badge ${tx.type === "EARN" ? "badge-completed" : tx.type === "REDEEM" ? "badge-pending" : "badge-confirmed"}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: tx.pointsChange < 0 ? "var(--coral-accent)" : "var(--sage-accent)" }}>
                        {tx.pointsChange > 0 ? `+${tx.pointsChange}` : tx.pointsChange}
                      </strong>
                    </td>
                    <td>{tx.balanceAfter}</td>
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
