/**
 * Tập trung xử lý xác thực giả lập (Mock Authentication) cho giai đoạn Lab 05.
 * Mục tiêu (Câu A & Câu D.3): tách biệt dữ liệu người dùng và vai trò tại một vị trí tập trung
 * để thuận tiện thay thế bằng Auth Service / Spring Security / JWT ở các Lab tiếp theo.
 */

const AUTH_STORAGE_KEY = "mithora_mart_mock_user";
const LOGGED_OUT_MARKER = "__LOGGED_OUT__";
export const AUTH_CHANGE_EVENT = "mithora-auth-change";

export const MOCK_ACCOUNTS = [
  {
    id: 1,
    username: "admin",
    password: "123",
    fullName: "Nguyễn Ngọc Minh Thư (Quản trị)",
    role: "Admin",
    phone: "0901234567",
    employeeCode: "NV001",
    defaultRoute: "/admin",
    description: "Toàn quyền trang Quản trị Admin & mở App POS",
  },
  {
    id: 2,
    username: "staff",
    password: "123",
    fullName: "Lê Hoàng Nam (Thu ngân POS)",
    role: "Staff",
    phone: "0908881122",
    employeeCode: "NV002",
    defaultRoute: "/pos",
    description: "Nhân viên bán hàng — đăng nhập vào thẳng App POS tại quầy",
  },
  {
    id: 3,
    username: "customer",
    password: "123",
    fullName: "Trần Quốc Bảo (Khách hàng)",
    role: "Customer",
    phone: "0912345678",
    employeeCode: null,
    defaultRoute: "/",
    description: "Khách hàng mua sắm Online, tích điểm & theo dõi đơn",
  },
];

function notifyAuthChange() {
  try {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  } catch {
    // Bỏ qua trong môi trường non-browser
  }
}

export const getDefaultRouteByRole = (role) => {
  switch (role) {
    case "Staff":
      return "/pos";
    case "Admin":
      return "/admin";
    default:
      return "/";
  }
};

export const getCurrentUser = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw === LOGGED_OUT_MARKER) {
      return null;
    }
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.username && parsed.role) {
        return parsed;
      }
    }
  } catch {
    // Bỏ qua lỗi đọc localStorage
  }
  return MOCK_ACCOUNTS[0];
};

export const loginMock = (username, password) => {
  const matched = MOCK_ACCOUNTS.find(
    (acc) =>
      acc.username.toLowerCase() === String(username || "").trim().toLowerCase() &&
      acc.password === String(password || "")
  );
  if (!matched) {
    return null;
  }
  const safeUser = {
    id: matched.id,
    username: matched.username,
    fullName: matched.fullName,
    role: matched.role,
    phone: matched.phone,
    employeeCode: matched.employeeCode,
  };
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(safeUser));
  } catch {
    // Bỏ qua lỗi ghi localStorage
  }
  notifyAuthChange();
  return safeUser;
};

export const switchMockUserByUsername = (username) => {
  const matched = MOCK_ACCOUNTS.find((acc) => acc.username === username);
  if (!matched) return null;
  return loginMock(matched.username, matched.password);
};

export const logoutMock = () => {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, LOGGED_OUT_MARKER);
  } catch {
    // Bỏ qua lỗi xóa localStorage
  }
  notifyAuthChange();
};

export const hasAnyRole = (roles = []) => {
  const current = getCurrentUser();
  return roles.includes(current?.role);
};
