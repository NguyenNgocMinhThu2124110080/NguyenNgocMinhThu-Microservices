import { useEffect, useRef, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { categoryService } from "../services/categoryService";
import { brandService } from "../services/brandService";
import {
  AUTH_CHANGE_EVENT,
  getCurrentUser,
  logoutMock,
} from "../services/authService";

export default function Header({ cartCount = 0 }) {
  const navigate = useNavigate();
  const navRef = useRef(null);

  const [keyword, setKeyword] = useState("");
  const [currentUser, setCurrentUser] = useState(getCurrentUser);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [openMenu, setOpenMenu] = useState(null); // "cat" | "brand" | "account" | null

  useEffect(() => {
    const syncAuth = () => setCurrentUser(getCurrentUser());
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);

    Promise.all([
      categoryService.getAll().catch(() => []),
      brandService.getAll().catch(() => []),
    ]).then(([cats, brs]) => {
      setCategories(cats || []);
      setBrands(brs || []);
    });

    const handleDocClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleDocClick);

    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
      document.removeEventListener("mousedown", handleDocClick);
    };
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setOpenMenu(null);
    const trimmed = keyword.trim();
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/products");
    }
  }

  function handleLogout() {
    setOpenMenu(null);
    logoutMock();
    navigate("/login");
  }

  const isStaffOrAdmin = currentUser?.role === "Staff" || currentUser?.role === "Admin";
  const accountShortName = currentUser ? currentUser.fullName.split(" (")[0] : "Tài khoản";

  return (
    <header className="site-header" ref={navRef}>
      {/* TẦNG 1: THANH XANH CHỦ ĐẠO (LOGO - TÌM KIẾM - TIỆN ÍCH) */}
      <div className="mt-header-main">
        <div className="container mt-header-main-inner">
          <Link to="/" className="mt-logo-link" onClick={() => setOpenMenu(null)}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 8.5h14l-1.1 11a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 8.5Z" fill="rgba(255,255,255,0.2)" />
              <path d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7" />
            </svg>
            <span className="mt-logo-text">MITHORA MART</span>
          </Link>

          <form className="mt-search-form" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              placeholder="Tìm sản phẩm..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <button type="submit" className="mt-search-btn">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span>Tìm</span>
            </button>
          </form>

          <div className="mt-header-icons">
            <Link to="/orders" className="mt-icon-action" onClick={() => setOpenMenu(null)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span>Tra cứu</span>
            </Link>

            <Link to="/cart" className="mt-icon-action" onClick={() => setOpenMenu(null)}>
              <span className="mt-icon-wrap">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="9" cy="20" r="1.5" />
                  <circle cx="17" cy="20" r="1.5" />
                  <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 8H7" />
                </svg>
                <span className="mt-cart-dot">{cartCount}</span>
              </span>
              <span>Giỏ hàng</span>
            </Link>

            <div className="mt-account-wrap">
              <button
                type="button"
                className="mt-icon-action mt-icon-btn"
                onClick={() => setOpenMenu((m) => (m === "account" ? null : "account"))}
                title={accountShortName}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8.5" r="4" />
                  <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
                </svg>
                <span className="mt-account-label">
                  {currentUser ? accountShortName.split(" ").slice(-1)[0] : "Tài khoản"}
                </span>
              </button>

              {openMenu === "account" && (
                <div className="mt-dropdown mt-dropdown-right">
                  {currentUser ? (
                    <div className="mt-dropdown-user">
                      <strong>{accountShortName}</strong>
                      <span>{currentUser.role}</span>
                    </div>
                  ) : (
                    <div className="mt-dropdown-user">
                      <strong>Khách vãng lai</strong>
                      <span>Chưa đăng nhập</span>
                    </div>
                  )}
                  <Link to="/customer-portal" onClick={() => setOpenMenu(null)}>
                    Thành viên &amp; Tích điểm
                  </Link>
                  {isStaffOrAdmin && (
                    <Link to="/pos" onClick={() => setOpenMenu(null)}>
                      Mở App POS bán tại quầy
                    </Link>
                  )}
                  {isStaffOrAdmin && (
                    <Link to="/staff-portal" onClick={() => setOpenMenu(null)}>
                      Cổng Nhân viên
                    </Link>
                  )}
                  {currentUser?.role === "Admin" && (
                    <Link to="/admin" onClick={() => setOpenMenu(null)}>
                      Trang Quản trị Admin
                    </Link>
                  )}
                  <Link to="/login" onClick={() => setOpenMenu(null)}>
                    {currentUser ? "Đổi tài khoản" : "Đăng nhập"}
                  </Link>
                  {currentUser && (
                    <button type="button" onClick={handleLogout}>
                      Đăng xuất
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TẦNG 2: THANH XANH NHẠT (DANH MỤC ⌄ - THƯƠNG HIỆU ⌄ - SẢN PHẨM - THÀNH VIÊN) */}
      <div className="mt-subnav">
        <div className="container mt-subnav-inner">
          <div className="mt-subnav-dropdown-wrap">
            <button
              type="button"
              className={`mt-subnav-item ${openMenu === "cat" ? "active" : ""}`}
              onClick={() => setOpenMenu((m) => (m === "cat" ? null : "cat"))}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 2 7 12 12 22 7 12 2" />
                <polyline points="2 12 12 17 22 12" />
                <polyline points="2 17 12 22 22 17" />
              </svg>
              <span>Danh mục</span>
              <span className="mt-caret">▾</span>
            </button>

            {openMenu === "cat" && (
              <div className="mt-dropdown">
                <Link to="/products" onClick={() => setOpenMenu(null)}>
                  Tất cả sản phẩm
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/products?categoryId=${cat.id}`}
                    onClick={() => setOpenMenu(null)}
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="mt-subnav-dropdown-wrap">
            <button
              type="button"
              className={`mt-subnav-item ${openMenu === "brand" ? "active" : ""}`}
              onClick={() => setOpenMenu((m) => (m === "brand" ? null : "brand"))}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
              </svg>
              <span>Thương hiệu</span>
              <span className="mt-caret">▾</span>
            </button>

            {openMenu === "brand" && (
              <div className="mt-dropdown">
                <Link to="/products" onClick={() => setOpenMenu(null)}>
                  Tất cả thương hiệu
                </Link>
                {brands.map((br) => (
                  <Link
                    key={br.id}
                    to={`/products?brandId=${br.id}`}
                    onClick={() => setOpenMenu(null)}
                  >
                    {br.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <NavLink
            to="/products"
            className={({ isActive }) => `mt-subnav-item ${isActive ? "active" : ""}`}
            onClick={() => setOpenMenu(null)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 8l-9-5-9 5v8l9 5 9-5V8Z" />
              <path d="M3 8l9 5 9-5M12 13v9" />
            </svg>
            <span>Sản phẩm</span>
          </NavLink>

          <NavLink
            to="/customer-portal"
            className={({ isActive }) => `mt-subnav-item ${isActive ? "active" : ""}`}
            onClick={() => setOpenMenu(null)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M7 9h10M7 13h6" />
            </svg>
            <span>Thành viên</span>
          </NavLink>

          {isStaffOrAdmin && (
            <Link
              to="/pos"
              className="mt-subnav-item"
              onClick={() => setOpenMenu(null)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="14" rx="2" />
                <path d="M7 18v2M17 18v2" />
              </svg>
              <span>App POS</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
