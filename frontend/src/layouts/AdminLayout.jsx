import { NavLink, Link, Outlet } from "react-router-dom";

export default function AdminLayout() {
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

        <NavLink
          to="/admin"
          end
          className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="9" rx="1.5" />
            <rect x="14" y="3" width="7" height="5" rx="1.5" />
            <rect x="14" y="12" width="7" height="9" rx="1.5" />
            <rect x="3" y="16" width="7" height="5" rx="1.5" />
          </svg>
          <span>Tổng quan</span>
        </NavLink>

        <Link to="/" className="nav-link">
          <span>← Về trang bán hàng</span>
        </Link>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
