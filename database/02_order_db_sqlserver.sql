-- =====================================================================
-- MITHORA MART - Order Service Database (SQL Server / T-SQL)
-- Service: order-service (Port 8082) | Database: order_db
-- Khuyến khích sử dụng DBMS thứ 2 (SQL Server) bên cạnh MySQL
-- =====================================================================

IF DB_ID('order_db') IS NULL
BEGIN
    CREATE DATABASE order_db;
END
GO

USE order_db;
GO

IF OBJECT_ID('dbo.orders', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.orders (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        customer_name NVARCHAR(100) NOT NULL,
        customer_phone NVARCHAR(20) NOT NULL,
        shipping_address NVARCHAR(255) NOT NULL,
        payment_method NVARCHAR(50),
        total_amount DECIMAL(12, 2),
        status NVARCHAR(30) NOT NULL DEFAULT 'PENDING',
        notes NVARCHAR(255),
        order_date DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        customer_id BIGINT NULL,
        order_channel NVARCHAR(20) DEFAULT 'ONLINE',
        used_points INT DEFAULT 0,
        discount_amount DECIMAL(12, 2) DEFAULT 0,
        final_amount DECIMAL(12, 2) DEFAULT 0,
        paid_amount DECIMAL(12, 2) DEFAULT 0
    );
END
GO

IF OBJECT_ID('dbo.order_items', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.order_items (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        product_id BIGINT NOT NULL,
        product_name NVARCHAR(150) NOT NULL,
        price DECIMAL(12, 2) NOT NULL,
        quantity INT NOT NULL,
        subtotal DECIMAL(12, 2),
        order_id BIGINT NOT NULL,
        CONSTRAINT chk_order_items_price CHECK (price > 0),
        CONSTRAINT chk_order_items_qty CHECK (quantity >= 1),
        CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES dbo.orders(id) ON DELETE CASCADE
    );
END
GO

-- Dữ liệu mẫu đơn hàng (chỉ thêm khi bảng orders đang trống)
IF NOT EXISTS (SELECT 1 FROM dbo.orders)
BEGIN
    INSERT INTO dbo.orders (
        customer_name, customer_phone, shipping_address, payment_method,
        total_amount, status, notes, order_date, customer_id,
        order_channel, used_points, discount_amount, final_amount, paid_amount
    ) VALUES
    (N'Nguyễn Ngọc Minh Thư', '0901234567', N'123 Lê Lợi, Quận 1, TP.HCM', 'CASH',
     90000.00, 'COMPLETED', N'Đơn mẫu tại quầy POS', DATEADD(HOUR, -3, SYSDATETIME()), 1,
     'POS', 0, 0.00, 90000.00, 90000.00),
    (N'Trần Quốc Bảo', '0912345678', N'45 Nguyễn Huệ, Quận 1, TP.HCM', 'COD',
     250000.00, 'PENDING', N'Giao hàng giờ hành chính', DATEADD(HOUR, -1, SYSDATETIME()), 2,
     'ONLINE', 0, 0.00, 250000.00, 250000.00);

    INSERT INTO dbo.order_items (product_id, product_name, price, quantity, subtotal, order_id) VALUES
    (1, N'Mì Hảo Hảo Tôm Chua Cay 75g', 4500.00, 10, 45000.00, 1),
    (15, N'Bánh Quy Hương Bơ Bibica 384g', 45000.00, 1, 45000.00, 1),
    (4, N'Thùng 24 lon Nước Ngọt Coca-Cola 320ml', 215000.00, 1, 215000.00, 2),
    (12, N'Nước Mắm Chin-su 40 độ đạm 500ml', 35000.00, 1, 35000.00, 2);
END
GO
