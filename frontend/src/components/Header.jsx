import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";

function BrandBagIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 8.5h14l-1.1 11a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 8.5Z"
        fill="#DCEBFA"
        stroke="#4C73A6"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7"
        stroke="#4C73A6"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M12 16.3s-2.6-1.6-2.6-3.3a1.5 1.5 0 0 1 2.6-1 1.5 1.5 0 0 1 2.6 1c0 1.7-2.6 3.3-2.6 3.3Z"
        fill="#FFFFFF"
        stroke="#4C73A6"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export default function Header({ cartCount = 0 }) {
  const [keyword, setKeyword] = useState("");
  const navigate = useNavigate();

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = keyword.trim();
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/products");
    }
  }

  return (
    <header className="site-header">
      <div className="container">
        <div className="header-top">
          <div className="header-brand-group">
            <Link to="/" className="brand-link">
              <span className="brand-icon">
                <BrandBagIcon />
              </span>
              <span className="brand-name-stack">
                <span className="brand-title">MITHORA</span>
                <span className="brand-mart">— MART —</span>
              </span>
            </Link>
            <div className="brand-tagline">
              Mua sắm tiện lợi
              <br />
              Trọn vẹn mỗi ngày
            </div>
          </div>

          <form className="header-search" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <button type="submit">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span>Tìm</span>
            </button>
          </form>

          <div className="header-actions">
            <Link to="/admin" className="header-action-link">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
              </svg>
              <span>Quản trị</span>
            </Link>

            <Link to="/cart" className="cart-badge-link">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="20" r="1.5" />
                <circle cx="17" cy="20" r="1.5" />
                <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 8H7" />
              </svg>
              <span>Giỏ hàng</span>
              <span className="cart-badge-count">{cartCount}</span>
            </Link>
          </div>
        </div>

        <div className="header-nav-bar">
          <nav className="nav-links">
            <NavLink
              to="/"
              end
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
              </svg>
              <span>Trang chủ</span>
            </NavLink>
            <NavLink
              to="/products"
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
              <span>Sản phẩm &amp; Đặt hàng</span>
            </NavLink>
            <NavLink
              to="/orders"
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="3" width="16" height="18" rx="2" />
                <path d="M8 8h8M8 12h8M8 16h5" />
              </svg>
              <span>Tra cứu đơn hàng</span>
            </NavLink>
            <NavLink
              to="/customer-portal"
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20v-1a6 6 0 0 1 12 0v1" />
              </svg>
              <span>Thành viên &amp; Điểm</span>
            </NavLink>
            <NavLink
              to="/staff-portal"
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              <span>Cổng Nhân viên</span>
            </NavLink>
          </nav>

          <span className="nav-note">Thực phẩm, Đồ uống &amp; Nhu yếu phẩm mỗi ngày</span>
        </div>
      </div>
    </header>
  );
}
