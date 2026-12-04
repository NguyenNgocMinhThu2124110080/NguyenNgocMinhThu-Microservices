export function formatCurrency(value) {
  return `${Number(value || 0).toLocaleString("vi-VN")} đ`;
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("vi-VN");
}

export function parseApiError(error, fallbackMessage = "Đã xảy ra lỗi khi kết nối Backend.") {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    return {
      message: data.message || "Dữ liệu không hợp lệ",
      fieldErrors: data.errors,
    };
  }
  if (data?.message) {
    return {
      message: data.message,
      fieldErrors: {},
    };
  }
  if (!error?.response) {
    return {
      message: "Không thể kết nối đến Backend Service. Vui lòng kiểm tra server đã chạy chưa.",
      fieldErrors: {},
    };
  }
  return {
    message: fallbackMessage,
    fieldErrors: {},
  };
}

export const ORDER_STATUS_OPTIONS = [
  { value: "PENDING", label: "Chờ xác nhận", badgeClass: "badge-pending" },
  { value: "CONFIRMED", label: "Đã xác nhận", badgeClass: "badge-confirmed" },
  { value: "SHIPPING", label: "Đang giao hàng", badgeClass: "badge-shipping" },
  { value: "COMPLETED", label: "Hoàn thành", badgeClass: "badge-completed" },
  { value: "CANCELLED", label: "Đã hủy", badgeClass: "badge-cancelled" },
];

export function getOrderStatusInfo(status) {
  return (
    ORDER_STATUS_OPTIONS.find((item) => item.value === status) || {
      value: status || "UNKNOWN",
      label: status || "Không xác định",
      badgeClass: "badge-pending",
    }
  );
}
