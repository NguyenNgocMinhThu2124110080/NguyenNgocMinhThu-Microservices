import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, useNavigate } from "react-router-dom";
import {
  AUTH_CHANGE_EVENT,
  getCurrentUser,
  logoutMock,
} from "../services/authService";

function formatTopbarClock(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return {
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
    day: `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`,
  };
}

export default function PosLayout() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(getCurrentUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const syncAuth = () => setCurrentUser(getCurrentUser());
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
      window.clearInterval(timer);
    };
  }, []);

  if (!currentUser) {
    return <Navigate to="/login?redirect=/pos" replace />;
  }

  const canUsePos = currentUser.role === "Staff" || currentUser.role === "Admin";
  const clock = formatTopbarClock(now);
  const displayName = (currentUser.fullName || "Nhân viên").split(" (")[0];

  function handleLogout() {
    logoutMock();
    navigate("/login?redirect=/pos");
  }

  if (!canUsePos) {
    return (
      <div className="login-page-shell">
        <div className="login-card" style={{ maxWidth: 480, textAlign: "center" }}>
          <h2 className="admin-card-title" style={{ marginBottom: 8 }}>
            Tài khoản không có quyền truy cập POS
          </h2>
          <p className="text-muted-cell" style={{ marginBottom: 18 }}>
            Vui lòng đăng nhập bằng tài khoản <strong>Staff</strong> hoặc <strong>Admin</strong>.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/login?redirect=/pos" className="btn-primary">
              Đổi tài khoản
            </Link>
            <Link to="/" className="btn-outline">
              Trang bán Online
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pos-app-shell">
      <header className="pos-topbar">
        <div className="pos-topbar-left">
          <button
            type="button"
            className="pos-icon-btn"
            aria-label="Mở menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <Link to="/pos" className="pos-topbar-brand">
            <span className="pos-brand-bag" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                <path d="M5 8.5h14l-1 11a2 2 0 0 1-2 1.8H8a2 2 0 0 1-2-1.8L5 8.5Z" fill="#e8f2fc" />
                <path d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7" />
              </svg>
            </span>
            <span className="pos-brand-text">
              <strong>MITHORA</strong>
              <small>Bách hóa tổng hợp</small>
            </span>
          </Link>

          <span className="pos-topbar-divider" aria-hidden="true" />

          <div className="pos-topbar-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
            </svg>
            <span>POS Bán hàng</span>
          </div>
        </div>

        <div className="pos-topbar-right">
          <div className="pos-user-dropdown-wrap">
            <button
              type="button"
              className="pos-staff-pill"
              onClick={() => setUserMenuOpen((prev) => !prev)}
            >
              <span className="pos-staff-avatar">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <span className="pos-staff-meta">
                <small>{currentUser.role === "Admin" ? "Quản trị" : "Nhân viên"}</small>
                <strong>{displayName}</strong>
              </span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {userMenuOpen && (
              <div className="pos-user-popover" onMouseLeave={() => setUserMenuOpen(false)}>
                <Link to="/staff-portal" onClick={() => setUserMenuOpen(false)}>Ca làm &amp; Chấm công</Link>
                {currentUser.role === "Admin" && (
                  <Link to="/admin" onClick={() => setUserMenuOpen(false)}>Trang Quản trị</Link>
                )}
                <Link to="/" onClick={() => setUserMenuOpen(false)}>Trang bán Online</Link>
                <Link to="/login?redirect=/pos" onClick={() => setUserMenuOpen(false)}>Đổi tài khoản</Link>
              </div>
            )}
          </div>

          <div className="pos-clock-chip">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" strokeLinecap="round" />
            </svg>
            <div>
              <strong>{clock.time}</strong>
              <small>{clock.day}</small>
            </div>
          </div>

          <button type="button" className="pos-logout-btn" onClick={handleLogout}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Đăng xuất</span>
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="pos-mobile-drawer">
          <Link to="/staff-portal" onClick={() => setMenuOpen(false)}>Ca làm</Link>
          {currentUser.role === "Admin" && (
            <Link to="/admin" onClick={() => setMenuOpen(false)}>Quản trị</Link>
          )}
          <Link to="/" onClick={() => setMenuOpen(false)}>Web Online</Link>
          <Link to="/login?redirect=/pos" onClick={() => setMenuOpen(false)}>Đổi tài khoản</Link>
          <button type="button" onClick={handleLogout}>Đăng xuất</button>
        </div>
      )}

      <main className="pos-main">
        <Outlet />
      </main>
    </div>
  );
}
