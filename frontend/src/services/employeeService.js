import { employeeApi } from "./api";

export const employeeService = {
  // Nhân viên
  getEmployees: async (search) => {
    const params = search ? { search } : undefined;
    const response = await employeeApi.get("/employees", { params });
    return response.data;
  },
  getEmployeeByPhone: async (phone) => {
    const response = await employeeApi.get(`/employees/phone/${encodeURIComponent(phone)}`);
    return response.data;
  },
  createEmployee: async (data) => {
    const response = await employeeApi.post("/employees", data);
    return response.data;
  },
  updateEmployee: async (id, data) => {
    const response = await employeeApi.put(`/employees/${id}`, data);
    return response.data;
  },
  deleteEmployee: async (id) => {
    const response = await employeeApi.delete(`/employees/${id}`);
    return response.data;
  },

  // Ca làm
  getShifts: async () => {
    const response = await employeeApi.get("/shifts");
    return response.data;
  },
  createShift: async (data) => {
    const response = await employeeApi.post("/shifts", data);
    return response.data;
  },
  deleteShift: async (id) => {
    const response = await employeeApi.delete(`/shifts/${id}`);
    return response.data;
  },

  // Đăng ký & Duyệt lịch làm
  getRegistrations: async (params) => {
    const response = await employeeApi.get("/shift-registrations", { params });
    return response.data;
  },
  registerShift: async (data) => {
    const response = await employeeApi.post("/shift-registrations", data);
    return response.data;
  },
  reviewRegistration: async (id, data) => {
    const response = await employeeApi.patch(`/shift-registrations/${id}/review`, data);
    return response.data;
  },

  // Đổi ca / Nghỉ phép
  getStaffRequests: async (employeeId) => {
    const params = employeeId ? { employeeId } : undefined;
    const response = await employeeApi.get("/staff-requests", { params });
    return response.data;
  },
  createStaffRequest: async (data) => {
    const response = await employeeApi.post("/staff-requests", data);
    return response.data;
  },
  reviewStaffRequest: async (id, data) => {
    const response = await employeeApi.patch(`/staff-requests/${id}/review`, data);
    return response.data;
  },

  // Chấm công
  getAttendances: async (employeeId) => {
    const params = employeeId ? { employeeId } : undefined;
    const response = await employeeApi.get("/attendances", { params });
    return response.data;
  },
  checkIn: async (data) => {
    const response = await employeeApi.post("/attendances/check-in", data);
    return response.data;
  },
  checkOut: async (data) => {
    const response = await employeeApi.post("/attendances/check-out", data);
    return response.data;
  },

  // Bảng lương
  getPayrolls: async (params) => {
    const response = await employeeApi.get("/payrolls", { params });
    return response.data;
  },
  generatePayrolls: async (data) => {
    const response = await employeeApi.post("/payrolls/generate", data);
    return response.data;
  },
  updatePayroll: async (id, data) => {
    const response = await employeeApi.put(`/payrolls/${id}`, data);
    return response.data;
  },
  paySalary: async (id) => {
    const response = await employeeApi.post(`/payrolls/${id}/pay`);
    return response.data;
  },
};
