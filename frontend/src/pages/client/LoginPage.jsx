import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  MOCK_ACCOUNTS,
  getCurrentUser,
  getDefaultRouteByRole,
  loginMock,
  switchMockUserByUsername,
} from "../../services/authService";

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get("redirect");

  const [username, setUsername] = useState("staff");
  const [password, setPassword] = useState("123");
  const [errorMsg, setErrorMsg] = useState("");
  const currentUser = getCurrentUser();

  function navigateAfterLogin(user) {
    if (redirectTarget && redirectTarget.startsWith("/")) {
      if (redirectTarget.startsWith("/admin") && user.role !== "Admin") {
        navigate(getDefaultRouteByRole(user.role), { replace: true });
        return;
      }
      if (redirectTarget.startsWith("/pos") && user.role === "Customer") {
        navigate("/", { replace: true });
        return;
      }
      navigate(redirectTarget, { replace: true });
      return;
    }
    navigate(getDefaultRouteByRole(user.role), { replace: true });
  }

  function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");
    if (!username.trim() || !password) {
      setErrorMsg("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
      return;
    }
    const loggedIn = loginMock(username, password);
    if (!loggedIn) {
      setErrorMsg("Sai tên đăng nhập hoặc mật khẩu (mật khẩu mẫu là 123).");
      return;
    }
    navigateAfterLogin(loggedIn);
  }

  function handleQuickSelect(acc) {
    setErrorMsg("");
    const loggedIn = switchMockUserByUsername(acc.username);
    if (loggedIn) {
      navigateAfterLogin(loggedIn);
    }
  }

  return (
    <div className="login-page-shell">
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <Link to="/" className="brand-link" style={{ justifyContent: "center" }}>
              <span className="brand-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 8.5h14l-1.1 11a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 8.5Z" fill="#DCEBFA" stroke="#4C73A6" strokeWidth="1.7" strokeLinejoin="round" />
                  <path d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7" stroke="#4C73A6" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </span>
              <span className="brand-name-stack">
                <span className="brand-title">MITHORA</span>
                <span className="brand-mart">— MART —</span>
              </span>
            </Link>
            <h1 className="section-title" style={{ marginTop: 14, marginBottom: 4, fontSize: "1.35rem" }}>
              Đăng nhập hệ thống bán hàng
            </h1>
            <p className="text-muted-cell" style={{ fontSize: "0.88rem" }}>
              Chọn tài khoản để tự động vào App POS thu ngân, Web Online hoặc Quản trị
            </p>
          </div>

          {currentUser && (
            <div className="alert-success" style={{ marginBottom: 14, fontSize: "0.88rem" }}>
              Đang đăng nhập: <strong>{currentUser.fullName}</strong> ({currentUser.role})
            </div>
          )}

          {errorMsg && <div className="alert-error">{errorMsg}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-field">
              <label htmlFor="login-username">Tên đăng nhập</label>
              <input
                id="login-username"
                type="text"
                placeholder="admin / staff / customer"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-password">Mật khẩu</label>
              <input
                id="login-password"
                type="password"
                placeholder="Mật khẩu mẫu: 123"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-primary" style={{ width: "100%" }}>
              Đăng nhập &amp; Điều hướng theo vai trò
            </button>
          </form>

          <div className="mock-accounts-box">
            <div className="mock-accounts-title">
              Đăng nhập nhanh (Mock Authentication — Lab 05)
            </div>
            <div className="mock-accounts-grid">
              {MOCK_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  className={`mock-account-card ${
                    currentUser?.username === acc.username ? "active" : ""
                  }`}
                  onClick={() => handleQuickSelect(acc)}
                >
                  <div className="mock-account-top">
                    <strong>{acc.role}</strong>
                    <span className="tag tag-ivory">{acc.defaultRoute}</span>
                  </div>
                  <div className="mock-account-name">{acc.fullName}</div>
                  <div className="mock-account-meta">
                    TK: <code>{acc.username}</code> / MK: <code>123</code>
                  </div>
                  <div className="mock-account-desc">{acc.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 16, textAlign: "center" }}>
            <Link to="/" className="link-pill">
              ← Tiếp tục xem trang bán hàng Online
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
