import { useEffect, useState } from "react";
import { employeeService } from "../../services/employeeService";
import { formatCurrency, parseApiError } from "../../utils/formatters";

const EMPTY_EMP = {
  code: "",
  fullName: "",
  phone: "",
  email: "",
  role: "STAFF",
  contractType: "PART_TIME",
  hourlyRate: 30000,
  monthlySalary: 0,
  active: "true",
};

export default function EmployeeManagePage() {
  const [activeTab, setActiveTab] = useState("employees");
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [staffRequests, setStaffRequests] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [payrolls, setPayrolls] = useState([]);

  const [empForm, setEmpForm] = useState(EMPTY_EMP);
  const [editingEmpId, setEditingEmpId] = useState(null);
  const [shiftForm, setShiftForm] = useState({ name: "", startTime: "07:00", endTime: "12:00", requiredStaff: 2, description: "" });
  const [attForm, setAttForm] = useState({ employeeId: "", shiftId: "" });
  const [payrollMonth, setPayrollMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [defaultAllowance, setDefaultAllowance] = useState(500000);

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  async function loadAll() {
    try {
      setLoading(true);
      setPageError("");
      const [eRes, sRes, regRes, reqRes, attRes, payRes] = await Promise.allSettled([
        employeeService.getEmployees(),
        employeeService.getShifts(),
        employeeService.getRegistrations(),
        employeeService.getStaffRequests(),
        employeeService.getAttendances(),
        employeeService.getPayrolls(),
      ]);
      if (eRes.status === "fulfilled") setEmployees(eRes.value);
      if (sRes.status === "fulfilled") setShifts(sRes.value);
      if (regRes.status === "fulfilled") setRegistrations(regRes.value);
      if (reqRes.status === "fulfilled") setStaffRequests(reqRes.value);
      if (attRes.status === "fulfilled") setAttendances(attRes.value);
      if (payRes.status === "fulfilled") setPayrolls(payRes.value);
      if (eRes.status === "rejected") setPageError("Chưa kết nối được Employee Service (8086).");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      employeeService.getEmployees(),
      employeeService.getShifts(),
      employeeService.getRegistrations(),
      employeeService.getStaffRequests(),
      employeeService.getAttendances(),
      employeeService.getPayrolls(),
    ]).then(([eRes, sRes, regRes, reqRes, attRes, payRes]) => {
      if (!active) return;
      if (eRes.status === "fulfilled") setEmployees(eRes.value);
      if (sRes.status === "fulfilled") setShifts(sRes.value);
      if (regRes.status === "fulfilled") setRegistrations(regRes.value);
      if (reqRes.status === "fulfilled") setStaffRequests(reqRes.value);
      if (attRes.status === "fulfilled") setAttendances(attRes.value);
      if (payRes.status === "fulfilled") setPayrolls(payRes.value);
      setPageError(eRes.status === "rejected" ? "Chưa kết nối được Employee Service (8086)." : "");
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function handleSaveEmp(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      const payload = {
        ...empForm,
        hourlyRate: Number(empForm.hourlyRate || 0),
        monthlySalary: Number(empForm.monthlySalary || 0),
        active: empForm.active === "true",
      };
      if (editingEmpId) {
        await employeeService.updateEmployee(editingEmpId, payload);
        setSuccessMsg("Đã cập nhật hồ sơ nhân viên.");
      } else {
        await employeeService.createEmployee(payload);
        setSuccessMsg("Đã thêm nhân viên mới.");
      }
      setEditingEmpId(null);
      setEmpForm(EMPTY_EMP);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể lưu nhân viên.").message);
    }
  }

  async function handleDeleteEmp(emp) {
    if (!window.confirm(`Xóa nhân viên ${emp.fullName} (${emp.code})?`)) return;
    try {
      await employeeService.deleteEmployee(emp.id);
      setSuccessMsg(`Đã xóa nhân viên ${emp.code}.`);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể xóa nhân viên.").message);
    }
  }

  async function handleCreateShift(e) {
    e.preventDefault();
    setPageError("");
    setSuccessMsg("");
    try {
      await employeeService.createShift({
        ...shiftForm,
        requiredStaff: Number(shiftForm.requiredStaff),
      });
      setSuccessMsg("Đã tạo ca làm việc mới.");
      setShiftForm({ name: "", startTime: "07:00", endTime: "12:00", requiredStaff: 2, description: "" });
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tạo ca làm.").message);
    }
  }

  async function handleReviewRegistration(reg, status) {
    let note = "";
    if (status === "REJECTED") {
      note = window.prompt("Nhập lý do từ chối lịch làm:") || "";
      if (!note.trim()) return;
    }
    try {
      await employeeService.reviewRegistration(reg.id, { status, note });
      setSuccessMsg(`Đã ${status === "APPROVED" ? "duyệt" : "từ chối"} đăng ký ca của ${reg.employeeName}.`);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể duyệt đăng ký ca.").message);
    }
  }

  async function handleReviewStaffRequest(req, status) {
    const note = status === "REJECTED" ? (window.prompt("Ghi chú / lý do:") || "Từ chối") : "Đồng ý";
    try {
      await employeeService.reviewStaffRequest(req.id, { status, note });
      setSuccessMsg(`Đã cập nhật yêu cầu của ${req.employeeName}.`);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể xử lý yêu cầu.").message);
    }
  }

  async function handleCheckInOut(action) {
    if (!attForm.employeeId) {
      setPageError("Vui lòng chọn nhân viên để chấm công.");
      return;
    }
    try {
      setPageError("");
      const payload = {
        employeeId: Number(attForm.employeeId),
        shiftId: attForm.shiftId ? Number(attForm.shiftId) : null,
      };
      if (action === "in") {
        await employeeService.checkIn(payload);
        setSuccessMsg("Đã ghi nhận chấm công VÀO CA.");
      } else {
        await employeeService.checkOut(payload);
        setSuccessMsg("Đã ghi nhận chấm công TAN CA.");
      }
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể chấm công.").message);
    }
  }

  async function handleGeneratePayrolls(e) {
    e.preventDefault();
    try {
      setPageError("");
      const list = await employeeService.generatePayrolls({
        month: payrollMonth,
        defaultAllowance: Number(defaultAllowance || 0),
      });
      setSuccessMsg(`Đã tổng hợp & tính lương tháng ${payrollMonth} cho ${list.length} nhân viên.`);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tính bảng lương.").message);
    }
  }

  async function handleEditBonusDeduction(p) {
    const bonusStr = window.prompt(`Nhập tiền thưởng cho ${p.employeeName} (hiện ${p.bonus}):`, String(p.bonus));
    if (bonusStr === null) return;
    const dedStr = window.prompt(`Nhập khoản khấu trừ cho ${p.employeeName} (hiện ${p.deduction}):`, String(p.deduction));
    if (dedStr === null) return;
    try {
      await employeeService.updatePayroll(p.id, {
        allowance: Number(p.allowance),
        bonus: Number(bonusStr || 0),
        deduction: Number(dedStr || 0),
      });
      setSuccessMsg(`Đã cập nhật thưởng/khấu trừ cho ${p.employeeName}.`);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể cập nhật bảng lương.").message);
    }
  }

  async function handlePaySalary(p) {
    if (!window.confirm(`Chi trả lương ${formatCurrency(p.netSalary)} cho ${p.employeeName}?`)) return;
    try {
      await employeeService.paySalary(p.id);
      setSuccessMsg(`Đã chi trả lương cho ${p.employeeName} & gửi phiếu chi sang Payment Service.`);
      await loadAll();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể chi trả lương.").message);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Nhân sự, Ca làm, Chấm công &amp; Tiền lương
        </h1>
        <button type="button" className="btn-outline" onClick={loadAll} disabled={loading}>
          Làm mới
        </button>
      </div>

      {pageError && <div className="alert-error">{pageError}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      <div className="tab-bar">
        <button type="button" className={`tab-btn ${activeTab === "employees" ? "active" : ""}`} onClick={() => setActiveTab("employees")}>
          Nhân viên ({employees.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "shifts" ? "active" : ""}`} onClick={() => setActiveTab("shifts")}>
          Ca làm &amp; Duyệt lịch ({registrations.filter((r) => r.status === "PENDING").length} chờ)
        </button>
        <button type="button" className={`tab-btn ${activeTab === "requests" ? "active" : ""}`} onClick={() => setActiveTab("requests")}>
          Đổi ca / Nghỉ phép ({staffRequests.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "attendance" ? "active" : ""}`} onClick={() => setActiveTab("attendance")}>
          Chấm công ({attendances.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "payroll" ? "active" : ""}`} onClick={() => setActiveTab("payroll")}>
          Bảng lương ({payrolls.length})
        </button>
      </div>

      {activeTab === "employees" && (
        <div className="admin-two-col admin-two-col-wide">
          <section className="admin-card">
            <h2 className="admin-card-title">{editingEmpId ? "Cập nhật nhân viên" : "Thêm nhân viên mới"}</h2>
            <form onSubmit={handleSaveEmp} className="admin-form">
              <div className="form-row-2">
                <div className="form-field">
                  <label>Mã NV *</label>
                  <input type="text" placeholder="NV004" value={empForm.code} onChange={(e) => setEmpForm({ ...empForm, code: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label>Họ tên *</label>
                  <input type="text" value={empForm.fullName} onChange={(e) => setEmpForm({ ...empForm, fullName: e.target.value })} required />
                </div>
              </div>
              <div className="form-row-2">
                <div className="form-field">
                  <label>Số điện thoại *</label>
                  <input type="text" value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label>Email</label>
                  <input type="email" value={empForm.email} onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })} />
                </div>
              </div>
              <div className="form-row-2">
                <div className="form-field">
                  <label>Vai trò</label>
                  <select value={empForm.role} onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}>
                    <option value="MANAGER">Quản lý</option>
                    <option value="CASHIER">Thu ngân</option>
                    <option value="WAREHOUSE">Thủ kho</option>
                    <option value="STAFF">Nhân viên bán hàng</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Loại hợp đồng</label>
                  <select value={empForm.contractType} onChange={(e) => setEmpForm({ ...empForm, contractType: e.target.value })}>
                    <option value="PART_TIME">Part-time (theo giờ)</option>
                    <option value="FULL_TIME">Full-time (theo tháng)</option>
                  </select>
                </div>
              </div>
              <div className="form-row-2">
                <div className="form-field">
                  <label>Lương giờ (VNĐ/h)</label>
                  <input type="number" value={empForm.hourlyRate} onChange={(e) => setEmpForm({ ...empForm, hourlyRate: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Lương tháng (Full-time)</label>
                  <input type="number" value={empForm.monthlySalary} onChange={(e) => setEmpForm({ ...empForm, monthlySalary: e.target.value })} />
                </div>
              </div>
              <div className="admin-form-actions">
                <button type="submit" className="btn-primary">{editingEmpId ? "Lưu thay đổi" : "Thêm nhân viên"}</button>
                {editingEmpId && (
                  <button type="button" className="btn-outline" onClick={() => { setEditingEmpId(null); setEmpForm(EMPTY_EMP); }}>Hủy sửa</button>
                )}
              </div>
            </form>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Danh sách nhân viên</h2>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã NV</th>
                    <th>Họ tên / SĐT</th>
                    <th>Vai trò</th>
                    <th>Hợp đồng</th>
                    <th>Mức lương</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp.id}>
                      <td><strong>{emp.code}</strong></td>
                      <td>
                        <div><strong>{emp.fullName}</strong></div>
                        <div className="text-muted-cell" style={{ fontSize: "0.8rem" }}>{emp.phone}</div>
                      </td>
                      <td><span className="tag">{emp.role}</span></td>
                      <td><span className={`status-badge ${emp.contractType === "FULL_TIME" ? "badge-confirmed" : "badge-pending"}`}>{emp.contractType}</span></td>
                      <td>
                        {emp.contractType === "FULL_TIME"
                          ? `${formatCurrency(emp.monthlySalary)}/tháng`
                          : `${formatCurrency(emp.hourlyRate)}/giờ`}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-sm btn-sm-edit"
                            onClick={() => {
                              setEditingEmpId(emp.id);
                              setEmpForm({
                                code: emp.code,
                                fullName: emp.fullName,
                                phone: emp.phone,
                                email: emp.email || "",
                                role: emp.role,
                                contractType: emp.contractType,
                                hourlyRate: emp.hourlyRate,
                                monthlySalary: emp.monthlySalary,
                                active: emp.active === false ? "false" : "true",
                              });
                            }}
                          >
                            Sửa
                          </button>
                          <button type="button" className="btn-sm btn-sm-delete" onClick={() => handleDeleteEmp(emp)}>Xóa</button>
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

      {activeTab === "shifts" && (
        <div className="admin-two-col admin-two-col-wide">
          <section className="admin-card">
            <h2 className="admin-card-title">Tạo ca làm việc</h2>
            <form onSubmit={handleCreateShift} className="admin-form">
              <div className="form-field">
                <label>Tên ca *</label>
                <input type="text" placeholder="Ca Tăng Cường" value={shiftForm.name} onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })} required />
              </div>
              <div className="form-row-2">
                <div className="form-field">
                  <label>Giờ vào</label>
                  <input type="time" value={shiftForm.startTime} onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label>Giờ tan</label>
                  <input type="time" value={shiftForm.endTime} onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })} required />
                </div>
              </div>
              <div className="form-field">
                <label>Số nhân viên cần</label>
                <input type="number" min="1" value={shiftForm.requiredStaff} onChange={(e) => setShiftForm({ ...shiftForm, requiredStaff: e.target.value })} required />
              </div>
              <button type="submit" className="btn-primary">Thêm ca làm</button>
            </form>

            <h3 className="admin-card-title" style={{ marginTop: 18 }}>Danh sách ca chuẩn ({shifts.length})</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {shifts.map((s) => (
                <div key={s.id} className="admin-detail-box" style={{ marginTop: 0 }}>
                  <div><strong>{s.name}</strong> ({s.startTime} - {s.endTime}) • Cần {s.requiredStaff} NV</div>
                </div>
              ))}
            </div>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Duyệt đăng ký ca Part-time &amp; Lịch chính thức</h2>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nhân viên</th>
                    <th>Ngày làm</th>
                    <th>Ca làm</th>
                    <th>Trạng thái</th>
                    <th>Lý do / Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.employeeName}</strong></td>
                      <td>{r.workDate}</td>
                      <td>{r.shiftName}</td>
                      <td>
                        <span className={`status-badge ${r.status === "APPROVED" ? "badge-completed" : r.status === "PENDING" ? "badge-pending" : "badge-cancelled"}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>
                        {r.status === "PENDING" ? (
                          <div className="table-actions">
                            <button type="button" className="btn-sm btn-sm-info" onClick={() => handleReviewRegistration(r, "APPROVED")}>Duyệt</button>
                            <button type="button" className="btn-sm btn-sm-delete" onClick={() => handleReviewRegistration(r, "REJECTED")}>Từ chối</button>
                          </div>
                        ) : (
                          <span className="text-muted-cell">{r.rejectReason || "—"}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === "requests" && (
        <section className="admin-card">
          <h2 className="admin-card-title">Yêu cầu Đổi ca / Nghỉ phép / Tăng ca</h2>
          {staffRequests.length === 0 ? (
            <p className="admin-empty-text">Chưa có yêu cầu nào từ nhân viên.</p>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nhân viên</th>
                    <th>Loại</th>
                    <th>Ngày</th>
                    <th>Lý do</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {staffRequests.map((req) => (
                    <tr key={req.id}>
                      <td><strong>{req.employeeName}</strong></td>
                      <td><span className="tag">{req.type}</span></td>
                      <td>{req.workDate} {req.shiftName ? `(${req.shiftName})` : ""}</td>
                      <td>{req.reason} {req.swapWithEmployeeName ? `(Đổi với ${req.swapWithEmployeeName})` : ""}</td>
                      <td>
                        <span className={`status-badge ${req.status === "APPROVED" ? "badge-completed" : req.status === "PENDING" ? "badge-pending" : "badge-cancelled"}`}>
                          {req.status}
                        </span>
                      </td>
                      <td>
                        {req.status === "PENDING" ? (
                          <div className="table-actions">
                            <button type="button" className="btn-sm btn-sm-info" onClick={() => handleReviewStaffRequest(req, "APPROVED")}>Duyệt</button>
                            <button type="button" className="btn-sm btn-sm-delete" onClick={() => handleReviewStaffRequest(req, "REJECTED")}>Từ chối</button>
                          </div>
                        ) : (
                          <span>{req.managerNote || "—"}</span>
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

      {activeTab === "attendance" && (
        <div className="admin-page" style={{ gap: 16 }}>
          <section className="admin-card">
            <h2 className="admin-card-title">Chấm công nhanh tại quầy</h2>
            <div className="form-row-3" style={{ alignItems: "end" }}>
              <div className="form-field">
                <label>Nhân viên</label>
                <select value={attForm.employeeId} onChange={(e) => setAttForm({ ...attForm, employeeId: e.target.value })}>
                  <option value="">-- Chọn nhân viên --</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.code} - {e.fullName}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Ca làm</label>
                <select value={attForm.shiftId} onChange={(e) => setAttForm({ ...attForm, shiftId: e.target.value })}>
                  <option value="">-- Ca linh hoạt --</option>
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.startTime}-{s.endTime})</option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn-primary" onClick={() => handleCheckInOut("in")}>Check-in Vào ca</button>
                <button type="button" className="btn-outline" onClick={() => handleCheckInOut("out")}>Check-out Tan ca</button>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Nhật ký chấm công</h2>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nhân viên</th>
                    <th>Ngày</th>
                    <th>Ca</th>
                    <th>Vào / Ra</th>
                    <th>Đi trễ / Tăng ca</th>
                    <th>Giờ công</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {attendances.map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.employeeName}</strong></td>
                      <td>{a.workDate}</td>
                      <td>{a.shiftName}</td>
                      <td>{a.checkInTime} → {a.checkOutTime || "..."}</td>
                      <td>Trễ {a.lateMinutes}p • OT {a.overtimeHours}h</td>
                      <td><strong>{a.workedHours} giờ</strong></td>
                      <td><span className={`status-badge ${a.status === "COMPLETED" ? "badge-completed" : "badge-pending"}`}>{a.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === "payroll" && (
        <div className="admin-page" style={{ gap: 16 }}>
          <section className="admin-card">
            <h2 className="admin-card-title">Tổng hợp giờ công &amp; Lập bảng lương định kỳ</h2>
            <form onSubmit={handleGeneratePayrolls} className="form-row-3" style={{ alignItems: "end" }}>
              <div className="form-field">
                <label>Tháng tính lương</label>
                <input type="month" value={payrollMonth} onChange={(e) => setPayrollMonth(e.target.value)} required />
              </div>
              <div className="form-field">
                <label>Phụ cấp mặc định (VNĐ)</label>
                <input type="number" min="0" value={defaultAllowance} onChange={(e) => setDefaultAllowance(e.target.value)} />
              </div>
              <button type="submit" className="btn-primary">Tính bảng lương tự động</button>
            </form>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Danh sách bảng lương</h2>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Tháng</th>
                    <th>Nhân viên</th>
                    <th>Hợp đồng</th>
                    <th>Giờ công</th>
                    <th>Lương cơ bản</th>
                    <th>Phụ cấp + Thưởng</th>
                    <th>Khấu trừ</th>
                    <th>Thực lĩnh</th>
                    <th>Trạng thái / Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {payrolls.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.month}</strong></td>
                      <td>{p.employeeName}</td>
                      <td>{p.contractType}</td>
                      <td>{p.totalHours}h (OT {p.overtimeHours}h)</td>
                      <td>{formatCurrency(p.basePay)}</td>
                      <td>{formatCurrency(Number(p.allowance) + Number(p.bonus))}</td>
                      <td>{formatCurrency(p.deduction)}</td>
                      <td><strong style={{ color: "var(--coral-accent)" }}>{formatCurrency(p.netSalary)}</strong></td>
                      <td>
                        <div className="table-actions">
                          <span className={`status-badge ${p.status === "PAID" ? "badge-completed" : "badge-pending"}`}>{p.status}</span>
                          {p.status !== "PAID" && (
                            <>
                              <button type="button" className="btn-sm btn-sm-edit" onClick={() => handleEditBonusDeduction(p)}>Thưởng/Phạt</button>
                              <button type="button" className="btn-sm btn-sm-info" onClick={() => handlePaySalary(p)}>Chi trả</button>
                            </>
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
    </div>
  );
}
