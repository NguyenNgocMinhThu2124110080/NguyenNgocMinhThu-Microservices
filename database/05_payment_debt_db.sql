-- =====================================================================
-- MITHORA MART - Payment & Debt Service Database (MySQL)
-- Service: payment-debt-service (Port 8085) | Database: payment_debt_db
-- =====================================================================

CREATE DATABASE IF NOT EXISTS payment_debt_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE payment_debt_db;

CREATE TABLE IF NOT EXISTS payment_transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    transaction_code VARCHAR(60) NOT NULL,
    direction VARCHAR(10) NOT NULL,
    category VARCHAR(40) NOT NULL,
    method VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL,
    amount DECIMAL(14, 2) NOT NULL,
    reference_id BIGINT,
    partner_name VARCHAR(150),
    partner_phone VARCHAR(30),
    qr_payload VARCHAR(500),
    note VARCHAR(255),
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_payment_tx_code UNIQUE (transaction_code)
);

CREATE TABLE IF NOT EXISTS customer_debts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL,
    customer_id BIGINT,
    customer_name VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(20),
    total_amount DECIMAL(14, 2) NOT NULL,
    paid_amount DECIMAL(14, 2) NOT NULL,
    remaining_amount DECIMAL(14, 2) NOT NULL,
    due_date DATE,
    status VARCHAR(20) NOT NULL,
    note VARCHAR(255),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_customer_debt_order UNIQUE (order_id)
);

CREATE TABLE IF NOT EXISTS supplier_debts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    import_receipt_id BIGINT NOT NULL,
    receipt_code VARCHAR(50),
    supplier_id BIGINT NOT NULL,
    supplier_name VARCHAR(150) NOT NULL,
    total_amount DECIMAL(14, 2) NOT NULL,
    paid_amount DECIMAL(14, 2) NOT NULL,
    remaining_amount DECIMAL(14, 2) NOT NULL,
    due_date DATE,
    status VARCHAR(20) NOT NULL,
    note VARCHAR(255),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_supplier_debt_receipt UNIQUE (import_receipt_id)
);

-- Dữ liệu mẫu giao dịch & công nợ đầu kỳ
INSERT IGNORE INTO payment_transactions (id, transaction_code, direction, category, method, status, amount, reference_id, partner_name, partner_phone, qr_payload, note, created_at) VALUES
(1, 'TX-SAMPLE-001', 'IN', 'SALE_RECEIPT', 'CASH', 'CONFIRMED', 90000.00, 1, 'Nguyễn Ngọc Minh Thư', '0901234567', NULL, 'Thu tiền đơn mẫu POS #1', NOW()),
(2, 'TX-SAMPLE-002', 'OUT', 'PURCHASE_PAYMENT', 'BANK_TRANSFER', 'CONFIRMED', 200000.00, 1, 'Công ty CP Acecook Việt Nam', NULL, NULL, 'Thanh toán một phần phiếu nhập PN-SAMPLE-001', NOW());

INSERT IGNORE INTO supplier_debts (id, import_receipt_id, receipt_code, supplier_id, supplier_name, total_amount, paid_amount, remaining_amount, due_date, status, note, created_at, updated_at) VALUES
(1, 1, 'PN-SAMPLE-001', 1, 'Công ty CP Acecook Việt Nam', 350000.00, 200000.00, 150000.00, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'PARTIAL', 'Công nợ mẫu phiếu nhập đầu kỳ', NOW(), NOW());
