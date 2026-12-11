-- =====================================================================
-- MITHORA MART - Employee Service Database (MySQL)
-- Service: employee-service (Port 8086) | Database: employee_db
-- =====================================================================

CREATE DATABASE IF NOT EXISTS employee_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE employee_db;

CREATE TABLE IF NOT EXISTS employees (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(30) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100),
    role VARCHAR(30) NOT NULL,
    contract_type VARCHAR(20) NOT NULL,
    hourly_rate DECIMAL(12, 2) NOT NULL,
    monthly_salary DECIMAL(14, 2) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_employees_code UNIQUE (code),
    CONSTRAINT uk_employees_phone UNIQUE (phone)
);

CREATE TABLE IF NOT EXISTS work_shifts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    required_staff INT NOT NULL DEFAULT 1,
    description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS shift_registrations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    employee_name VARCHAR(120) NOT NULL,
    shift_id BIGINT NOT NULL,
    shift_name VARCHAR(80) NOT NULL,
    work_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    reject_reason VARCHAR(255),
    created_at DATETIME(6) NOT NULL
);

CREATE TABLE IF NOT EXISTS staff_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    employee_name VARCHAR(120) NOT NULL,
    type VARCHAR(20) NOT NULL,
    work_date DATE NOT NULL,
    shift_id BIGINT,
    shift_name VARCHAR(80),
    swap_with_employee_name VARCHAR(120),
    reason VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL,
    manager_note VARCHAR(255),
    created_at DATETIME(6) NOT NULL
);

CREATE TABLE IF NOT EXISTS attendances (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    employee_name VARCHAR(120) NOT NULL,
    work_date DATE NOT NULL,
    shift_id BIGINT,
    shift_name VARCHAR(80),
    check_in_time TIME,
    check_out_time TIME,
    late_minutes INT NOT NULL DEFAULT 0,
    early_leave_minutes INT NOT NULL DEFAULT 0,
    overtime_hours DOUBLE NOT NULL DEFAULT 0,
    worked_hours DOUBLE NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL,
    note VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS payrolls (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT NOT NULL,
    employee_name VARCHAR(120) NOT NULL,
    contract_type VARCHAR(20) NOT NULL,
    month VARCHAR(10) NOT NULL,
    total_hours DOUBLE NOT NULL DEFAULT 0,
    overtime_hours DOUBLE NOT NULL DEFAULT 0,
    base_pay DECIMAL(14, 2) NOT NULL DEFAULT 0,
    allowance DECIMAL(14, 2) NOT NULL DEFAULT 0,
    bonus DECIMAL(14, 2) NOT NULL DEFAULT 0,
    deduction DECIMAL(14, 2) NOT NULL DEFAULT 0,
    net_salary DECIMAL(14, 2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL,
    created_at DATETIME(6) NOT NULL
);

-- Dữ liệu mẫu Ca làm & Nhân viên (khớp EmployeeDataSeeder)
INSERT IGNORE INTO work_shifts (id, name, start_time, end_time, required_staff, description) VALUES
(1, 'Ca Sáng', '07:00:00', '12:00:00', 2, 'Mở cửa & sắp xếp hàng hóa buổi sáng'),
(2, 'Ca Chiều', '12:00:00', '17:00:00', 2, 'Bán hàng & nhận hàng nhập buổi chiều'),
(3, 'Ca Tối', '17:00:00', '22:00:00', 3, 'Cao điểm tối & kiểm kho cuối ngày');

INSERT IGNORE INTO employees (id, code, full_name, phone, email, role, contract_type, hourly_rate, monthly_salary, active, created_at) VALUES
(1, 'NV001', 'Nguyễn Ngọc Minh Thư', '0901234567', 'minhthu@mithoramart.vn', 'MANAGER', 'FULL_TIME', 45000.00, 12000000.00, TRUE, NOW()),
(2, 'NV002', 'Lê Hoàng Nam', '0908881122', 'namle@mithoramart.vn', 'STAFF', 'PART_TIME', 30000.00, 0.00, TRUE, NOW()),
(3, 'NV003', 'Phạm Thảo Vy', '0907773344', 'vypham@mithoramart.vn', 'CASHIER', 'PART_TIME', 32000.00, 0.00, TRUE, NOW());
