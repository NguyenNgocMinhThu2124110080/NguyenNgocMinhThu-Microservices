# Thư mục Cơ sở dữ liệu (Database Scripts) — MITHORA MART

Mỗi Microservice sở hữu 1 Database hoàn toàn độc lập (*Database-per-Service*), sử dụng **2 hệ quản trị CSDL khác nhau (MySQL + SQL Server)**:

| STT | Script SQL | Service | DBMS | Database |
|---|---|---|---|---|
| 1 | [product_db_sample_data.sql](./product_db_sample_data.sql) | `product-service` (`8081`) | MySQL | `product_db` |
| 2 | [02_order_db_sqlserver.sql](./02_order_db_sqlserver.sql) | `order-service` (`8082`) | **SQL Server** | `order_db` |
| 3 | [03_inventory_db.sql](./03_inventory_db.sql) | `inventory-service` (`8083`) | MySQL | `inventory_db` |
| 4 | [04_customer_db.sql](./04_customer_db.sql) | `customer-service` (`8084`) | MySQL | `customer_db` |
| 5 | [05_payment_debt_db.sql](./05_payment_debt_db.sql) | `payment-debt-service` (`8085`) | MySQL | `payment_debt_db` |
| 6 | [06_employee_db.sql](./06_employee_db.sql) | `employee-service` (`8086`) | MySQL | `employee_db` |

## Lưu ý khởi tạo
- Các service `product-service`, `customer-service`, `employee-service` đã kèm `CommandLineRunner` DataSeeder tự nạp dữ liệu ban đầu nếu bảng còn trống.
- Tất cả 6 script sử dụng `CREATE DATABASE IF NOT EXISTS` / `CREATE TABLE IF NOT EXISTS` và `INSERT IGNORE` (MySQL) hoặc `IF NOT EXISTS` (SQL Server) để khởi tạo nhanh hoặc bổ sung dữ liệu mẫu an toàn khi kiểm thử.
- Không có bất kỳ service nào truy cập chéo sang Database của service khác.
