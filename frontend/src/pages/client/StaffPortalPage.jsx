import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { employeeService } from "../../services/employeeService";
import { getCurrentUser } from "../../services/authService";
import { formatCurrency, parseApiError } from "../../utils/formatters";

export default function StaffPortalPage() {
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState("");

  const [registrations, setRegistrations] = useState([]);
  const [staffRequests, setStaffRequests] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [activeTab, setActiveTab] = useState("register");

  const [regForm, setRegForm] = useState(() => ({
    shiftId: "",
    workDate: new Date().toISOString().slice(0, 10),
  }));
  const [reqForm, setReqForm] = useState(() => ({
    type: "SWAP",
    workDate: new Date().toISOString().slice(0, 10),
    shiftId: "",
    swapWithEmployeeName: "",
    reason: "",
  }));
  const [attShiftId, setAttShiftId] = useState("");

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const selectedEmp = employees.find((e) => String(e.id) === String(selectedEmpId)) || null;

  async function loadPersonalData(empId) {
    if (!empId) return;
    const [regRes, reqRes, attRes, payRes] = await Promise.allSettled([
      employeeService.getRegistrations({ employeeId: empId }),
      employeeService.getStaffRequests(empId),
      employeeService.getAttendances(empId),
      employeeService.getPayrolls({ employeeId: empId }),
    ]);
    if (regRes.status === "fulfilled") setRegistrations(regRes.value);
    if (reqRes.status === "fulfilled") setStaffRequests(reqRes.value);
    if (attRes.status === "fulfilled") setAttendances(attRes.value);
    if (payRes.status === "fulfilled") setPayrolls(payRes.value);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      employeeService.getEmployees(),
      employeeService.getShifts(),
    ])
      .then(([empList, shiftList]) => {
        if (!active) return;
        setEmployees(empList);
        setShifts(shiftList);
        if (empList.length > 0) {
          const currentUser = getCurrentUser();
          const matchedEmp = empList.find(
            (e) =>
              (currentUser?.employeeCode && e.code === currentUser.employeeCode) ||
              (currentUser?.phone && e.phone === currentUser.phone)
          );
          const defaultEmp = matchedEmp || empList.find((e) => e.contractType === "PART_TIME") || empList[0];
          setSelectedEmpId((prev) => prev || String(defaultEmp.id));
        }
        if (shiftList.length > 0) {
          setRegForm((p) => ({ ...p, shiftId: p.shiftId || String(shiftList[0].id) }));
          setAttShiftId((prev) => prev || String(shiftList[0].id));
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Chưa kết nối được Employee Service (8086).");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedEmpId) return;
    let active = true;
    Promise.allSettled([
      employeeService.getRegistrations({ employeeId: selectedEmpId }),
      employeeService.getStaffRequests(selectedEmpId),
      employeeService.getAttendances(selectedEmpId),
      employeeService.getPayrolls({ employeeId: selectedEmpId }),
    ]).then(([regRes, reqRes, attRes, payRes]) => {
      if (!active) return;
      if (regRes.status === "fulfilled") setRegistrations(regRes.value);
      if (reqRes.status === "fulfilled") setStaffRequests(reqRes.value);
      if (attRes.status === "fulfilled") setAttendances(attRes.value);
      if (payRes.status === "fulfilled") setPayrolls(payRes.value);
    });
    return () => { active = false; };
  }, [selectedEmpId]);

  async function handleRegisterShift(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await employeeService.registerShift({
        employeeId: Number(selectedEmpId),
        shiftId: Number(regForm.shiftId),
        workDate: regForm.workDate,
      });
      setSuccessMsg("Đã gửi yêu cầu đăng ký ca làm (đang chờ Quản lý duyệt).");
      await loadPersonalData(selectedEmpId);
    } catch (error) {
      setErrorMsg(parseApiError(error, "Không thể đăng ký ca làm.").message);
    }
  }

  async function handleCreateStaffRequest(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await employeeService.createStaffRequest({
        employeeId: Number(selectedEmpId),
        type: reqForm.type,
        workDate: reqForm.workDate,
        shiftId: reqForm.shiftId ? Number(reqForm.shiftId) : null,
        swapWithEmployeeName: reqForm.swapWithEmployeeName.trim() || null,
        reason: reqForm.reason.trim(),
      });
      setSuccessMsg("Đã gửi yêu cầu đổi ca / nghỉ phép.");
      setReqForm({ ...reqForm, swapWithEmployeeName: "", reason: "" });
      await loadPersonalData(selectedEmpId);
    } catch (error) {
      setErrorMsg(parseApiError(error, "Không thể gửi yêu cầu.").message);
    }
  }

  async function handleCheckInOut(action) {
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const payload = {
        employeeId: Number(selectedEmpId),
        shiftId: attShiftId ? Number(attShiftId) : null,
      };
      if (action === "in") {
        await employeeService.checkIn(payload);
        setSuccessMsg("Check-in vào ca thành công!");
      } else {
        await employeeService.checkOut(payload);
        setSuccessMsg("Check-out tan ca thành công!");
      }
      await loadPersonalData(selectedEmpId);
    } catch (error) {
      setErrorMsg(parseApiError(error, "Không thể chấm công.").message);
    }
  }

  const officialSchedule = registrations.filter((r) => r.status === "APPROVED");

  return (
    <div>
      <div className="page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Cổng Nhân viên (Lịch làm Part-time, Chấm công &amp; Lương)
        </h1>
        <Link to="/pos" className="btn-primary">
          ← Mở App POS thu ngân
        </Link>
      </div>

      {errorMsg && <div className="alert-error">{errorMsg}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      <section className="admin-card" style={{ marginBottom: 18 }}>
        <div className="form-row-2" style={{ alignItems: "center" }}>
          <div className="form-field">
            <label>Chọn tài khoản nhân viên đang làm việc</label>
            <select value={selectedEmpId} onChange={(e) => setSelectedEmpId(e.target.value)}>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.code} — {e.fullName} ({e.contractType} • {e.role})
                </option>
              ))}
            </select>
          </div>
          {selectedEmp && (
            <div className="admin-detail-box" style={{ marginTop: 0 }}>
              <div><strong>{selectedEmp.fullName}</strong> ({selectedEmp.code})</div>
              <div>
                Hợp đồng: <span className="tag">{selectedEmp.contractType}</span> • Mức lương:{" "}
                <strong>
                  {selectedEmp.contractType === "FULL_TIME"
                    ? `${formatCurrency(selectedEmp.monthlySalary)}/tháng`
                    : `${formatCurrency(selectedEmp.hourlyRate)}/giờ`}
                </strong>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="tab-bar">
        <button type="button" className={`tab-btn ${activeTab === "register" ? "active" : ""}`} onClick={() => setActiveTab("register")}>
          Đăng ký lịch làm ({registrations.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "official" ? "active" : ""}`} onClick={() => setActiveTab("official")}>
          Lịch làm chính thức ({officialSchedule.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "requests" ? "active" : ""}`} onClick={() => setActiveTab("requests")}>
          Đổi ca &amp; Nghỉ phép ({staffRequests.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "attendance" ? "active" : ""}`} onClick={() => setActiveTab("attendance")}>
          Chấm công ({attendances.length})
        </button>
        <button type="button" className={`tab-btn ${activeTab === "payroll" ? "active" : ""}`} onClick={() => setActiveTab("payroll")}>
          Bảng lương cá nhân ({payrolls.length})
        </button>
      </div>

      {activeTab === "register" && (
        <div className="admin-two-col">
          <section className="admin-card">
            <h2 className="admin-card-title">Đăng ký ca làm Part-time</h2>
            <form onSubmit={handleRegisterShift} className="admin-form">
              <div className="form-field">
                <label>Ngày làm việc *</label>
                <input type="date" value={regForm.workDate} onChange={(e) => setRegForm({ ...regForm, workDate: e.target.value })} required />
              </div>
              <div className="form-field">
                <label>Chọn ca mong muốn *</label>
                <select value={regForm.shiftId} onChange={(e) => setRegForm({ ...regForm, shiftId: e.target.value })} required>
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.startTime} - {s.endTime})</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-primary">Gửi đăng ký ca</button>
            </form>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Theo dõi trạng thái lịch đăng ký</h2>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th>Ca</th>
                    <th>Trạng thái</th>
                    <th>Ghi chú / Lý do</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((r) => (
                    <tr key={r.id}>
                      <td>{r.workDate}</td>
                      <td>{r.shiftName}</td>
                      <td>
                        <span className={`status-badge ${r.status === "APPROVED" ? "badge-completed" : r.status === "PENDING" ? "badge-pending" : "badge-cancelled"}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>{r.rejectReason || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === "official" && (
        <section className="admin-card">
          <h2 className="admin-card-title">Lịch làm việc chính thức đã được duyệt</h2>
          {officialSchedule.length === 0 ? (
            <p className="admin-empty-text">Chưa có ca làm chính thức nào được duyệt.</p>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Ngày làm việc</th>
                    <th>Ca làm</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {officialSchedule.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.workDate}</strong></td>
                      <td>{r.shiftName}</td>
                      <td><span className="status-badge badge-completed">ĐÃ PHÂN CÔNG</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "requests" && (
        <div className="admin-two-col">
          <section className="admin-card">
            <h2 className="admin-card-title">Gửi yêu cầu Đổi ca / Nghỉ phép</h2>
            <form onSubmit={handleCreateStaffRequest} className="admin-form">
              <div className="form-row-2">
                <div className="form-field">
                  <label>Loại yêu cầu</label>
                  <select value={reqForm.type} onChange={(e) => setReqForm({ ...reqForm, type: e.target.value })}>
                    <option value="SWAP">Đổi ca</option>
                    <option value="LEAVE">Xin nghỉ phép</option>
                    <option value="OVERTIME">Đăng ký tăng ca</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Ngày</label>
                  <input type="date" value={reqForm.workDate} onChange={(e) => setReqForm({ ...reqForm, workDate: e.target.value })} required />
                </div>
              </div>
              {reqForm.type === "SWAP" && (
                <div className="form-field">
                  <label>Đổi với nhân viên</label>
                  <input type="text" placeholder="Tên đồng nghiệp nhận ca..." value={reqForm.swapWithEmployeeName} onChange={(e) => setReqForm({ ...reqForm, swapWithEmployeeName: e.target.value })} />
                </div>
              )}
              <div className="form-field">
                <label>Lý do *</label>
                <textarea rows={2} value={reqForm.reason} onChange={(e) => setReqForm({ ...reqForm, reason: e.target.value })} required />
              </div>
              <button type="submit" className="btn-primary">Gửi yêu cầu</button>
            </form>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Trạng thái yêu cầu đã gửi</h2>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Loại</th>
                    <th>Ngày</th>
                    <th>Lý do</th>
                    <th>Trạng thái</th>
                    <th>Phản hồi QL</th>
                  </tr>
                </thead>
                <tbody>
                  {staffRequests.map((req) => (
                    <tr key={req.id}>
                      <td><span className="tag">{req.type}</span></td>
                      <td>{req.workDate}</td>
                      <td>{req.reason}</td>
                      <td><span className={`status-badge ${req.status === "APPROVED" ? "badge-completed" : req.status === "PENDING" ? "badge-pending" : "badge-cancelled"}`}>{req.status}</span></td>
                      <td>{req.managerNote || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === "attendance" && (
        <div className="admin-page" style={{ gap: 16 }}>
          <section className="admin-card">
            <h2 className="admin-card-title">Chấm công hôm nay</h2>
            <div className="form-row-2" style={{ alignItems: "end" }}>
              <div className="form-field">
                <label>Ca làm việc</label>
                <select value={attShiftId} onChange={(e) => setAttShiftId(e.target.value)}>
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.startTime} - {s.endTime})</option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" className="btn-primary" onClick={() => handleCheckInOut("in")}>Check-in Vào ca</button>
                <button type="button" className="btn-outline" onClick={() => handleCheckInOut("out")}>Check-out Tan ca</button>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <h2 className="admin-card-title">Lịch sử chấm công cá nhân</h2>
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th>Ca</th>
                    <th>Vào → Ra</th>
                    <th>Đi trễ / Tăng ca</th>
                    <th>Số giờ công</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {attendances.map((a) => (
                    <tr key={a.id}>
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
        <section className="admin-card">
          <h2 className="admin-card-title">Bảng lương cá nhân</h2>
          {payrolls.length === 0 ? (
            <p className="admin-empty-text">Chưa có kỳ lương nào được tổng hợp cho nhân viên này.</p>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Tháng</th>
                    <th>Giờ công</th>
                    <th>Lương cơ bản</th>
                    <th>Phụ cấp</th>
                    <th>Thưởng</th>
                    <th>Khấu trừ</th>
                    <th>Thực lĩnh</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {payrolls.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.month}</strong></td>
                      <td>{p.totalHours}h (OT {p.overtimeHours}h)</td>
                      <td>{formatCurrency(p.basePay)}</td>
                      <td>{formatCurrency(p.allowance)}</td>
                      <td>{formatCurrency(p.bonus)}</td>
                      <td>{formatCurrency(p.deduction)}</td>
                      <td><strong style={{ color: "var(--coral-accent)" }}>{formatCurrency(p.netSalary)}</strong></td>
                      <td><span className={`status-badge ${p.status === "PAID" ? "badge-completed" : "badge-pending"}`}>{p.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
