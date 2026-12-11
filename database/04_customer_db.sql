-- =====================================================================
-- MITHORA MART - Customer Service Database (MySQL)
-- Service: customer-service (Port 8084) | Database: customer_db
-- =====================================================================

CREATE DATABASE IF NOT EXISTS customer_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE customer_db;

CREATE TABLE IF NOT EXISTS customers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100),
    address VARCHAR(255),
    points INT NOT NULL DEFAULT 0,
    total_spent DECIMAL(14, 2) NOT NULL DEFAULT 0,
    tier VARCHAR(20) NOT NULL DEFAULT 'STANDARD',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_customers_phone UNIQUE (phone)
);

CREATE TABLE IF NOT EXISTS point_rules (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    earn_unit_amount DECIMAL(12, 2) NOT NULL DEFAULT 10000.00,
    earn_points_per_unit INT NOT NULL DEFAULT 1,
    redeem_value_per_point DECIMAL(12, 2) NOT NULL DEFAULT 1000.00,
    min_redeem_points INT NOT NULL DEFAULT 1,
    updated_at DATETIME(6) NOT NULL
);

CREATE TABLE IF NOT EXISTS point_transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    customer_name VARCHAR(120),
    order_id BIGINT,
    type VARCHAR(20) NOT NULL,
    points_change INT NOT NULL,
    balance_after INT NOT NULL,
    note VARCHAR(255),
    created_at DATETIME(6) NOT NULL
);

-- Quy tắc tích/đổi điểm mặc định (10.000đ = 1 điểm; 1 điểm = 1.000đ)
INSERT IGNORE INTO point_rules (id, earn_unit_amount, earn_points_per_unit, redeem_value_per_point, min_redeem_points, updated_at) VALUES
(1, 10000.00, 1, 1000.00, 1, NOW());

-- Dữ liệu mẫu Khách hàng (khớp CustomerDataSeeder)
INSERT IGNORE INTO customers (id, full_name, phone, email, address, points, total_spent, tier, active, created_at) VALUES
(1, 'Nguyễn Ngọc Minh Thư', '0901234567', 'minhthu@mithoramart.vn', '123 Lê Lợi, Quận 1, TP.HCM', 50, 1250000.00, 'SILVER', TRUE, NOW()),
(2, 'Trần Quốc Bảo', '0912345678', 'quocbao@gmail.com', '45 Nguyễn Huệ, Quận 1, TP.HCM', 20, 350000.00, 'STANDARD', TRUE, NOW());

INSERT IGNORE INTO point_transactions (id, customer_id, customer_name, order_id, type, points_change, balance_after, note, created_at) VALUES
(1, 1, 'Nguyễn Ngọc Minh Thư', NULL, 'ADJUST', 50, 50, 'Điểm chào mừng thành viên MITHORA MART', NOW());
