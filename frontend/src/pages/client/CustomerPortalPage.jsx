import { useState } from "react";
import { Link } from "react-router-dom";
import { customerService } from "../../services/customerService";
import { orderService } from "../../services/orderService";
import { paymentDebtService } from "../../services/paymentDebtService";
import { getCurrentUser } from "../../services/authService";
import { formatCurrency, formatDateTime, getOrderStatusInfo, getPointTransactionBadgeClass, parseApiError } from "../../utils/formatters";

export default function CustomerPortalPage() {
  const currentUser = getCurrentUser();
  const [phoneInput, setPhoneInput] = useState(() =>
    currentUser?.role === "Customer" && currentUser?.phone ? currentUser.phone : "0901234567"
  );
  const [nameInput, setNameInput] = useState("");
  const [customer, setCustomer] = useState(null);
  const [pointTx, setPointTx] = useState([]);
  const [debts, setDebts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("points");
  const [profileForm, setProfileForm] = useState({ fullName: "", email: "", address: "" });
  const [payDraft, setPayDraft] = useState({ debtId: null, amount: "", method: "QR", qrUrl: "" });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  async function loadCustomerBundle(cust) {
    setCustomer(cust);
    setProfileForm({
      fullName: cust.fullName || "",
      email: cust.email || "",
      address: cust.address || "",
    });
    const [txRes, debtRes, orderRes] = await Promise.allSettled([
      customerService.getTransactions(cust.id),
      paymentDebtService.getCustomerDebts({ phone: cust.phone }),
      orderService.getAll({ phone: cust.phone }),
    ]);
    setPointTx(txRes.status === "fulfilled" ? txRes.value : []);
    setDebts(debtRes.status === "fulfilled" ? debtRes.value : []);
    setOrders(orderRes.status === "fulfilled" ? orderRes.value : []);
  }

  async function handleLoginOrRegister(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    const phone = phoneInput.trim();
    if (!phone) {
      setErrorMsg("Vui lòng nhập số điện thoại.");
      return;
    }
    try {
      setLoading(true);
      let cust;
      try {
        cust = await customerService.getByPhone(phone);
      } catch {
        if (!nameInput.trim()) {
          setErrorMsg("Số điện thoại chưa có tài khoản. Vui lòng nhập thêm Họ tên để đăng ký thành viên mới.");
          return;
        }
        cust = await customerService.registerOrLogin({
          fullName: nameInput.trim(),
          phone,
        });
        setSuccessMsg("Đã đăng ký tài khoản thành viên mới thành công!");
      }
      await loadCustomerBundle(cust);
    } catch (error) {
      setErrorMsg(parseApiError(error, "Không thể kết nối Customer Service (8084).").message);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateProfile(e) {
    e.preventDefault();
    if (!customer) return;
    try {
      setErrorMsg("");
      const updated = await customerService.update(customer.id, {
        fullName: profileForm.fullName.trim(),
        phone: customer.phone,
        email: profileForm.email.trim() || null,
        address: profileForm.address.trim() || null,
        active: true,
      });
      setCustomer(updated);
      setSuccessMsg("Đã cập nhật thông tin cá nhân.");
    } catch (error) {
      setErrorMsg(parseApiError(error, "Không thể cập nhật thông tin.").message);
    }
  }

  async function openPayDebt(d) {
    let qrUrl = "";
    try {
      const qr = await paymentDebtService.getQrPreview(d.remainingAmount, `THUNO-DH${d.orderId}`);
      qrUrl = qr.qrUrl;
    } catch {
      qrUrl = "";
    }
    setPayDraft({ debtId: d.id, amount: String(d.remainingAmount), method: "QR", qrUrl });
  }

  async function handlePayDebt(e) {
    e.preventDefault();
    try {
      setErrorMsg("");
      await paymentDebtService.payCustomerDebt(payDraft.debtId, {
        amount: Number(payDraft.amount),
        method: payDraft.method,
        note: "Khách hàng thanh toán công nợ trên Cổng thành viên",
      });
      setSuccessMsg("Thanh toán công nợ thành công!");
      setPayDraft({ debtId: null, amount: "", method: "QR", qrUrl: "" });
      await loadCustomerBundle(customer);
    } catch (error) {
      setErrorMsg(parseApiError(error, "Không thể thanh toán nợ.").message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Tài khoản Khách hàng, Điểm thưởng &amp; Công nợ
        </h1>
        <Link to="/products" className="link-pill">← Tiếp tục mua sắm</Link>
      </div>

      <section className="admin-card" style={{ marginBottom: 18 }}>
        <h2 className="admin-card-title">Đăng nhập / Đăng ký bằng Số điện thoại</h2>
        <form onSubmit={handleLoginOrRegister} className="form-row-3" style={{ alignItems: "end" }}>
          <div className="form-field">
            <label>Số điện thoại *</label>
            <input
              type="text"
              placeholder="Ví dụ: 0901234567"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label>Họ tên (chỉ cần nếu đăng ký mới)</label>
            <input
              type="text"
              placeholder="Nguyễn Văn A"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Đang tải..." : "Tra cứu / Đăng nhập"}
          </button>
        </form>
        {errorMsg && <div className="alert-error" style={{ marginTop: 12, marginBottom: 0 }}>{errorMsg}</div>}
        {successMsg && <div className="alert-success" style={{ marginTop: 12, marginBottom: 0 }}>{successMsg}</div>}
      </section>

      {customer && (
        <div>
          <div className="stat-grid" style={{ marginBottom: 18 }}>
            <div className="stat-card">
              <div className="stat-label">Thành viên</div>
              <div className="stat-value" style={{ fontSize: "1.2rem" }}>{customer.fullName}</div>
              <span className="stat-hint">Hạng: {customer.tier} • {customer.phone}</span>
            </div>
            <div className="stat-card">
              <div className="stat-label">Điểm thưởng hiện có</div>
              <div className="stat-value" style={{ color: "var(--sage-accent)" }}>{customer.points} điểm</div>
              <span className="stat-hint">Dùng để giảm giá khi thanh toán giỏ hàng</span>
            </div>
            <div className="stat-card">
              <div className="stat-label">Tổng chi tiêu tích lũy</div>
              <div className="stat-value stat-value-revenue" style={{ fontSize: "1.25rem" }}>
                {formatCurrency(customer.totalSpent)}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Công nợ đang còn</div>
              <div className="stat-value" style={{ fontSize: "1.25rem", color: "var(--coral-accent)" }}>
                {formatCurrency(debts.reduce((s, d) => s + Number(d.remainingAmount || 0), 0))}
              </div>
            </div>
          </div>

          <div className="tab-bar">
            <button type="button" className={`tab-btn ${activeTab === "points" ? "active" : ""}`} onClick={() => setActiveTab("points")}>
              Lịch sử điểm thưởng ({pointTx.length})
            </button>
            <button type="button" className={`tab-btn ${activeTab === "debts" ? "active" : ""}`} onClick={() => setActiveTab("debts")}>
              Công nợ của tôi ({debts.length})
            </button>
            <button type="button" className={`tab-btn ${activeTab === "orders" ? "active" : ""}`} onClick={() => setActiveTab("orders")}>
              Đơn hàng đã đặt ({orders.length})
            </button>
            <button type="button" className={`tab-btn ${activeTab === "profile" ? "active" : ""}`} onClick={() => setActiveTab("profile")}>
              Cập nhật thông tin
            </button>
          </div>

          {activeTab === "points" && (
            <section className="admin-card">
              <h2 className="admin-card-title">Lịch sử tích &amp; đổi điểm</h2>
              {pointTx.length === 0 ? (
                <p className="admin-empty-text">Chưa có giao dịch điểm thưởng.</p>
              ) : (
                <div className="table-responsive">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Loại</th>
                        <th>Biến động</th>
                        <th>Số dư sau</th>
                        <th>Đơn hàng</th>
                        <th>Ghi chú</th>
                        <th>Thời gian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pointTx.map((tx) => (
                        <tr key={tx.id}>
                          <td><span className={`status-badge ${getPointTransactionBadgeClass(tx.type)}`}>{tx.type}</span></td>
                          <td>
                            <strong style={{ color: tx.pointsChange < 0 ? "var(--coral-accent)" : "var(--sage-accent)" }}>
                              {tx.pointsChange > 0 ? `+${tx.pointsChange}` : tx.pointsChange} điểm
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
              )}
            </section>
          )}

          {activeTab === "debts" && (
            <section className="admin-card">
              <h2 className="admin-card-title">Công nợ phải thanh toán</h2>
              {payDraft.debtId && (
                <form onSubmit={handlePayDebt} className="qr-box" style={{ marginBottom: 16 }}>
                  <strong>Thanh toán công nợ #{payDraft.debtId}</strong>
                  <div className="form-row-3" style={{ width: "100%", alignItems: "end" }}>
                    <div className="form-field">
                      <label>Số tiền trả</label>
                      <input type="number" min="100" value={payDraft.amount} onChange={(e) => setPayDraft({ ...payDraft, amount: e.target.value })} required />
                    </div>
                    <div className="form-field">
                      <label>Phương thức</label>
                      <select value={payDraft.method} onChange={(e) => setPayDraft({ ...payDraft, method: e.target.value })}>
                        <option value="QR">Quét mã QR</option>
                        <option value="BANK_TRANSFER">Chuyển khoản</option>
                        <option value="CASH">Tiền mặt tại quầy</option>
                      </select>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button type="submit" className="btn-primary">Xác nhận trả nợ</button>
                      <button type="button" className="btn-outline" onClick={() => setPayDraft({ debtId: null, amount: "", method: "QR", qrUrl: "" })}>Hủy</button>
                    </div>
                  </div>
                  {(payDraft.method === "QR" || payDraft.method === "BANK_TRANSFER") && payDraft.qrUrl && (
                    <img src={payDraft.qrUrl} alt="QR trả nợ" style={{ maxWidth: 180, borderRadius: 8 }} />
                  )}
                </form>
              )}

              {debts.length === 0 ? (
                <p className="admin-empty-text">Bạn không có khoản công nợ nào.</p>
              ) : (
                <div className="table-responsive">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Đơn hàng</th>
                        <th>Tổng hóa đơn</th>
                        <th>Đã thanh toán</th>
                        <th>Còn nợ</th>
                        <th>Hạn trả</th>
                        <th>Trạng thái</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {debts.map((d) => (
                        <tr key={d.id}>
                          <td><strong>#{d.orderId}</strong></td>
                          <td>{formatCurrency(d.totalAmount)}</td>
                          <td>{formatCurrency(d.paidAmount)}</td>
                          <td><strong style={{ color: "var(--coral-accent)" }}>{formatCurrency(d.remainingAmount)}</strong></td>
                          <td>{d.dueDate}</td>
                          <td><span className={`status-badge ${d.status === "PAID" ? "badge-completed" : "badge-pending"}`}>{d.status}</span></td>
                          <td>
                            {d.status !== "PAID" && (
                              <button type="button" className="btn-sm btn-sm-info" onClick={() => openPayDebt(d)}>Thanh toán ngay</button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeTab === "orders" && (
            <section className="admin-card">
              <h2 className="admin-card-title">Lịch sử đơn hàng</h2>
              {orders.length === 0 ? (
                <p className="admin-empty-text">Chưa có đơn hàng nào.</p>
              ) : (
                <div className="table-responsive">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Mã ĐH</th>
                        <th>Kênh</th>
                        <th>Phương thức</th>
                        <th>Giảm giá</th>
                        <th>Thành tiền</th>
                        <th>Trạng thái</th>
                        <th>Ngày đặt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => {
                        const info = getOrderStatusInfo(o.status);
                        return (
                          <tr key={o.id}>
                            <td><strong>#{o.id}</strong></td>
                            <td>{o.orderChannel || "ONLINE"}</td>
                            <td>{o.paymentMethod}</td>
                            <td>{formatCurrency(o.discountAmount)}</td>
                            <td><strong>{formatCurrency(o.totalAmount)}</strong></td>
                            <td><span className={`status-badge ${info.badgeClass}`}>{info.label}</span></td>
                            <td className="text-muted-cell">{formatDateTime(o.orderDate)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeTab === "profile" && (
            <section className="admin-card">
              <h2 className="admin-card-title">Cập nhật thông tin cá nhân</h2>
              <form onSubmit={handleUpdateProfile} className="admin-form" style={{ maxWidth: 480 }}>
                <div className="form-field">
                  <label>Họ tên *</label>
                  <input type="text" value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label>Email</label>
                  <input type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Địa chỉ</label>
                  <input type="text" value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} />
                </div>
                <button type="submit" className="btn-primary">Lưu thông tin</button>
              </form>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
