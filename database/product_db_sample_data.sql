-- =====================================================================
-- MITHORA MART - Product Service Database (MySQL)
-- Service: product-service (Port 8081) | Database: product_db
-- =====================================================================

CREATE DATABASE IF NOT EXISTS product_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE product_db;

CREATE TABLE IF NOT EXISTS categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS brands (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS suppliers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(100),
    address VARCHAR(255),
    supplied_categories VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uk_suppliers_code UNIQUE (code)
);

CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(12, 2) NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    description TEXT,
    image_url VARCHAR(500),
    status BOOLEAN NOT NULL DEFAULT TRUE,
    sku VARCHAR(60),
    import_price DECIMAL(12, 2),
    category_id BIGINT,
    brand_id BIGINT,
    supplier_id BIGINT,
    CONSTRAINT chk_products_price CHECK (price > 0),
    CONSTRAINT chk_products_qty CHECK (quantity >= 0),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT fk_products_brand FOREIGN KEY (brand_id) REFERENCES brands(id),
    CONSTRAINT fk_products_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

CREATE TABLE IF NOT EXISTS product_images (
    product_id BIGINT NOT NULL,
    sort_order INT NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    PRIMARY KEY (product_id, sort_order),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Dữ liệu mẫu Danh mục (idempotent với INSERT IGNORE)
INSERT IGNORE INTO categories (id, name, description) VALUES
(1, 'Thực phẩm khô', 'Mì, gạo, bún, miến, cháo ăn liền'),
(2, 'Đồ uống', 'Nước ngọt, nước suối, trà, cà phê'),
(3, 'Sữa & Sản phẩm sữa', 'Sữa tươi, sữa đặc, sữa chua, bơ, phô mai'),
(4, 'Gia vị & Nước chấm', 'Nước mắm, tương, muối, đường, bột ngọt'),
(5, 'Bánh kẹo & Snack', 'Bánh quy, kẹo, snack các loại');

-- Dữ liệu mẫu Thương hiệu
INSERT IGNORE INTO brands (id, name, description) VALUES
(1, 'Vinamilk', 'Công ty Cổ phần Sữa Việt Nam'),
(2, 'TH True Milk', 'Tập đoàn TH'),
(3, 'Acecook', 'Acecook Việt Nam'),
(4, 'Masan', 'Tập đoàn Masan'),
(5, 'Coca-Cola', 'The Coca-Cola Company'),
(6, 'Nestle', 'Nestle Việt Nam'),
(7, 'Bibica', 'Công ty CP Bibica');

-- Dữ liệu mẫu Nhà cung cấp (khớp với SupplierDataSeeder)
INSERT IGNORE INTO suppliers (id, code, name, phone, email, address, supplied_categories, active) VALUES
(1, 'NCC001', 'Công ty CP Acecook Việt Nam', '02838154064', 'contact@acecookvietnam.vn', 'Lô II-3, Đường số 11, KCN Tân Bình, TP.HCM', 'Thực phẩm khô, Mì ăn liền', TRUE),
(2, 'NCC002', 'Công ty CP Sữa Việt Nam (Vinamilk)', '02854155555', 'vinamilk@vinamilk.com.vn', '10 Tân Trào, Quận 7, TP.HCM', 'Sữa, Đồ uống dinh dưỡng', TRUE),
(3, 'NCC003', 'Nhà phân phối Hàng Tiêu Dùng Sài Gòn', '0909888777', 'sales@saigonfmcg.vn', '255 Nguyễn Văn Linh, Quận 7, TP.HCM', 'Nước giải khát, Hóa phẩm gia dụng', TRUE);

-- Dữ liệu mẫu Sản phẩm
INSERT IGNORE INTO products (id, name, price, quantity, description, image_url, status, sku, import_price, category_id, brand_id, supplier_id) VALUES
(1, 'Mì Hảo Hảo Tôm Chua Cay 75g', 4500.00, 200, 'Mì ăn liền vị tôm chua cay Acecook', '/images/products/mi-hao-hao-tom-chua-cay.jpg', TRUE, 'SKU-HH-TCC', 3500.00, 1, 3, 1),
(2, 'Mì Hảo Hảo Sa Tế Hành 75g', 4500.00, 150, 'Mì ăn liền vị sa tế hành Acecook', '/images/products/mi-hao-hao-sa-te-hanh.jpg', TRUE, 'SKU-HH-STH', 3500.00, 1, 3, 1),
(3, 'Phở Bò Ăn Liền Đệ Nhất 65g', 8000.00, 120, 'Phở bò ăn liền hương vị truyền thống Acecook', '/images/products/pho-bo-de-nhat.jpg', TRUE, 'SKU-DN-PB', 6200.00, 1, 3, 1),
(4, 'Thùng 24 lon Nước Ngọt Coca-Cola 320ml', 215000.00, 80, 'Nước ngọt có gas Coca-Cola thùng 24 lon', '/images/products/thung-coca-cola-24-lon.jpg', TRUE, 'SKU-CC-24L', 180000.00, 2, 5, 3),
(5, 'Trà Xanh Không Độ 500ml', 10000.00, 300, 'Trà xanh đóng chai không đường', '/images/products/tra-xanh-khong-do-500ml.jpg', TRUE, 'SKU-TX-500', 7500.00, 2, 4, 3),
(6, 'Nước suối Lavie 500ml', 5000.00, 500, 'Nước khoáng thiên nhiên Lavie', '/images/products/nuoc-suoi-lavie-500ml.jpg', TRUE, 'SKU-LV-500', 3200.00, 2, 6, 3),
(7, 'Cà phê sữa đá Nescafe lon 180ml', 12000.00, 180, 'Cà phê sữa đá đóng lon tiện lợi Nestle', '/images/products/ca-phe-sua-da-nescafe-lon.jpg', TRUE, 'SKU-NC-180', 9000.00, 2, 6, 3),
(8, 'Thùng 48 Hộp Sữa Tươi Vinamilk 180ml', 385000.00, 50, 'Sữa tươi tiệt trùng ít đường Vinamilk', '/images/products/thung-sua-tuoi-vinamilk-48.jpg', TRUE, 'SKU-VNM-48', 330000.00, 3, 1, 2),
(9, 'Sữa Tươi TH True Milk 1 lít', 32000.00, 100, 'Sữa tươi thanh trùng nguyên chất TH', '/images/products/sua-tuoi-th-true-milk-1l.jpg', TRUE, 'SKU-TH-1L', 25500.00, 3, 2, 2),
(10, 'Sữa Đặc Có Đường Ngôi Sao Phương Nam 380g', 25000.00, 90, 'Sữa đặc có đường Vinamilk', '/images/products/sua-dac-ngoi-sao-phuong-nam.png', TRUE, 'SKU-NSPN-380', 19500.00, 3, 1, 2),
(11, 'Sữa Chua Vinamilk Có Đường 100g x 4 hũ', 28000.00, 80, 'Sữa chua ăn Vinamilk lốc 4 hũ', '/images/products/sua-chua-vinamilk-4-hu.png', TRUE, 'SKU-VNM-SC4', 22000.00, 3, 1, 2),
(12, 'Nước Mắm Chin-su 40 độ đạm 500ml', 35000.00, 150, 'Nước mắm Chin-su đậm đà hương vị Nam Bộ', '/images/products/nuoc-mam-chinsu-500ml.jpg', TRUE, 'SKU-CS-NM500', 27000.00, 4, 4, 3),
(13, 'Tương Ớt Chin-su 250g', 18000.00, 200, 'Tương ớt đậm đặc Chin-su', '/images/products/tuong-ot-chinsu-250g.png', TRUE, 'SKU-CS-TO250', 13500.00, 4, 4, 3),
(14, 'Hạt Nêm Chinsu Ngọt Tôm Thịt 400g', 32000.00, 140, 'Hạt nêm từ tôm và thịt thăn xương ống', '/images/products/hat-nem-chinsu-400g.png', TRUE, 'SKU-CS-HN400', 24500.00, 4, 4, 3),
(15, 'Bánh Quy Hương Bơ Bibica 384g', 45000.00, 120, 'Bánh quy giòn hương bơ thơm ngon Bibica', '/images/products/banh-quy-bo-bibica-384g.webp', TRUE, 'SKU-BBC-384', 35000.00, 5, 7, 3);
