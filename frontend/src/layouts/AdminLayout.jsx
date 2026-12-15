import { useEffect, useState } from "react";
import { NavLink, Link, Navigate, Outlet, useNavigate } from "react-router-dom";
import {
  AUTH_CHANGE_EVENT,
  getCurrentUser,
  logoutMock,
} from "../services/authService";

const ADMIN_NAV_ITEMS = [
  {
    to: "/admin",
    end: true,
    label: "Tổng quan",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    ),
  },
  {
    to: "/admin/categories",
    label: "Loại sản phẩm",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 6h16M4 12h16M4 18h10" />
      </svg>
    ),
  },
  {
    to: "/admin/brands",
    label: "Thương hiệu",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 12 12 20l-9-9V4h7l10 8Z" />
        <circle cx="7.5" cy="8.5" r="1" />
      </svg>
    ),
  },
  {
    to: "/admin/suppliers",
    label: "Nhà cung cấp",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 7h13v10H3zM16 10h4l1 2v5h-5z" />
        <circle cx="7.5" cy="17.5" r="1.5" />
        <circle cx="17.5" cy="17.5" r="1.5" />
      </svg>
    ),
  },
  {
    to: "/admin/products",
    label: "Sản phẩm",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
      </svg>
    ),
  },
  {
    to: "/admin/inventory",
    label: "Kho & Nhập hàng",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9l9-6 9 6v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
        <path d="M9 21V12h6v9" />
      </svg>
    ),
  },
  {
    to: "/admin/orders",
    label: "Đơn hàng",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </svg>
    ),
  },
  {
    to: "/admin/customers",
    label: "Khách hàng & Điểm",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" />
        <path d="M19 8v6M16 11h6" />
      </svg>
    ),
  },
  {
    to: "/admin/payments",
    label: "Thanh toán & Nợ",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
      </svg>
    ),
  },
  {
    to: "/admin/employees",
    label: "Nhân sự & Lương",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="7" r="4" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
      </svg>
    ),
  },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(getCurrentUser);

  useEffect(() => {
    const syncAuth = () => setCurrentUser(getCurrentUser());
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
  }, []);

  if (!currentUser) {
    return <Navigate to="/login?redirect=/admin" replace />;
  }

  if (currentUser.role !== "Admin") {
    return (
      <div className="login-page-shell">
        <div className="login-card" style={{ maxWidth: 480, textAlign: "center" }}>
          <h2 className="admin-card-title" style={{ marginBottom: 8 }}>
            Khu vực dành cho Quản trị viên (Admin)
          </h2>
          <p className="text-muted-cell" style={{ marginBottom: 18 }}>
            Bạn đang dùng tài khoản <strong>{currentUser.fullName}</strong> (vai trò{" "}
            <strong>{currentUser.role}</strong>).
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            {currentUser.role === "Staff" && (
              <Link to="/pos" className="btn-primary">
                Vào App POS bán hàng
              </Link>
            )}
            <Link to="/login?redirect=/admin" className="btn-outline">
              Đổi sang tài khoản Admin
            </Link>
            <Link to="/" className="btn-outline">
              Về trang bán hàng Online
            </Link>
          </div>
        </div>
      </div>
    );
  }

  function handleLogout() {
    logoutMock();
    navigate("/login?redirect=/admin");
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="brand-link" style={{ marginBottom: 12 }}>
          <span className="brand-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 8.5h14l-1.1 11a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 8.5Z" fill="#DCEBFA" stroke="#4C73A6" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7" stroke="#4C73A6" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <div className="brand-title">MITHORA</div>
            <div className="brand-mart">MART • ADMIN</div>
          </div>
        </div>

        <div className="admin-user-box">
          <div style={{ fontWeight: 700, fontSize: "0.86rem" }}>{currentUser.fullName}</div>
          <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4, flexWrap: "wrap" }}>
            <span className="tag">{currentUser.role}</span>
            <Link to="/login" className="link-pill" style={{ fontSize: "0.78rem" }}>
              Đổi TK
            </Link>
            <button type="button" className="btn-thumb-remove" style={{ width: "auto", padding: "0 8px", fontSize: "0.75rem" }} onClick={handleLogout}>
              Thoát
            </button>
          </div>
        </div>

        <nav className="admin-nav-list">
          {ADMIN_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <Link to="/pos" className="nav-link" style={{ backgroundColor: "var(--sky-pastel)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="14" rx="2" />
              <path d="M7 18v2M17 18v2M7 9h6M7 13h4" />
            </svg>
            <span>Mở App POS tại quầy</span>
          </Link>
          <Link to="/" className="nav-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
            <span>Trang bán hàng Online</span>
          </Link>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
