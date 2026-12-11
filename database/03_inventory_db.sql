-- =====================================================================
-- MITHORA MART - Inventory Service Database (MySQL)
-- Service: inventory-service (Port 8083) | Database: inventory_db
-- =====================================================================

CREATE DATABASE IF NOT EXISTS inventory_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE inventory_db;

CREATE TABLE IF NOT EXISTS inventories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    product_name VARCHAR(150),
    quantity INT NOT NULL DEFAULT 0,
    min_threshold INT NOT NULL DEFAULT 10,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_inventories_product UNIQUE (product_id),
    CONSTRAINT chk_inventories_qty CHECK (quantity >= 0)
);

CREATE TABLE IF NOT EXISTS import_receipts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    receipt_code VARCHAR(50) NOT NULL,
    supplier_id BIGINT NOT NULL,
    supplier_name VARCHAR(150),
    total_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
    paid_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
    debt_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(40),
    status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    note VARCHAR(255),
    created_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_import_receipts_code UNIQUE (receipt_code)
);

CREATE TABLE IF NOT EXISTS import_receipt_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    import_receipt_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    product_name VARCHAR(150),
    quantity INT NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    subtotal DECIMAL(14, 2) NOT NULL,
    CONSTRAINT fk_import_items_receipt FOREIGN KEY (import_receipt_id) REFERENCES import_receipts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS stock_transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    product_name VARCHAR(150),
    order_id BIGINT,
    type VARCHAR(20) NOT NULL,
    quantity_change INT NOT NULL,
    remaining_quantity INT NOT NULL,
    note VARCHAR(255),
    created_at DATETIME(6) NOT NULL
);

-- Dữ liệu tồn kho mẫu khớp 15 sản phẩm ban đầu
INSERT IGNORE INTO inventories (product_id, product_name, quantity, min_threshold, updated_at) VALUES
(1, 'Mì Hảo Hảo Tôm Chua Cay 75g', 200, 20, NOW()),
(2, 'Mì Hảo Hảo Sa Tế Hành 75g', 150, 20, NOW()),
(3, 'Phở Bò Ăn Liền Đệ Nhất 65g', 120, 15, NOW()),
(4, 'Thùng 24 lon Nước Ngọt Coca-Cola 320ml', 80, 10, NOW()),
(5, 'Trà Xanh Không Độ 500ml', 300, 25, NOW()),
(6, 'Nước suối Lavie 500ml', 500, 30, NOW()),
(7, 'Cà phê sữa đá Nescafe lon 180ml', 180, 20, NOW()),
(8, 'Thùng 48 Hộp Sữa Tươi Vinamilk 180ml', 50, 10, NOW()),
(9, 'Sữa Tươi TH True Milk 1 lít', 100, 15, NOW()),
(10, 'Sữa Đặc Có Đường Ngôi Sao Phương Nam 380g', 90, 15, NOW()),
(11, 'Sữa Chua Vinamilk Có Đường 100g x 4 hũ', 80, 15, NOW()),
(12, 'Nước Mắm Chin-su 40 độ đạm 500ml', 150, 15, NOW()),
(13, 'Tương Ớt Chin-su 250g', 200, 20, NOW()),
(14, 'Hạt Nêm Chinsu Ngọt Tôm Thịt 400g', 140, 15, NOW()),
(15, 'Bánh Quy Hương Bơ Bibica 384g', 120, 15, NOW());

-- Phiếu nhập hàng mẫu
INSERT IGNORE INTO import_receipts (id, receipt_code, supplier_id, supplier_name, total_amount, paid_amount, debt_amount, payment_method, status, note, created_at) VALUES
(1, 'PN-SAMPLE-001', 1, 'Công ty CP Acecook Việt Nam', 350000.00, 200000.00, 150000.00, 'BANK_TRANSFER', 'COMPLETED', 'Phiếu nhập mẫu đầu kỳ', NOW());

INSERT IGNORE INTO import_receipt_items (id, import_receipt_id, product_id, product_name, quantity, unit_price, subtotal) VALUES
(1, 1, 1, 'Mì Hảo Hảo Tôm Chua Cay 75g', 100, 3500.00, 350000.00);
