# Tài liệu Kiến trúc Hệ thống — MITHORA MART (V2)

**Sinh viên thực hiện:** Nguyễn Ngọc Minh Thư  
**MSSV:** `2124110080`  
**Đề tài:** Quản lý bán hàng MITHORA MART (Kiến trúc Microservices)

---

## 1. Danh sách Business Microservices, Port và Database

| STT | Tên Service | Thư mục mã nguồn | Port | Database (DBMS) | Chức năng phụ trách |
|---|---|---|---|---|---|
| 1 | Product Service | `backend/product-service` | `8081` | `product_db` (MySQL) | Loại sản phẩm, Thương hiệu, Nhà cung cấp (`Supplier`), Sản phẩm (`SKU`, `importPrice`, `price`, `quantity`) |
| 2 | Order Service | `backend/order-service` | `8082` | `order_db` (SQL Server) | Giỏ hàng/Đơn hàng Online & Bán tại quầy (`POS`), đổi điểm thưởng, thanh toán trước, phát sự kiện RabbitMQ |
| 3 | Inventory Service | `backend/inventory-service` | `8083` | `inventory_db` (MySQL) | Tồn kho, kiểm kê điều chỉnh (`ADJUST`), phiếu nhập hàng NCC (`ImportReceipt`), lịch sử biến động kho |
| 4 | Customer Service | `backend/customer-service` | `8084` | `customer_db` (MySQL) | Hồ sơ khách hàng, hạng thành viên (`STANDARD`/`SILVER`/`GOLD`), quy tắc điểm thưởng, lịch sử cộng/trừ điểm |
| 5 | Payment & Debt Service | `backend/payment-debt-service` | `8085` | `payment_debt_db` (MySQL) | Giao dịch thu/chi (`CASH`, `BANK_TRANSFER`, `QR`, `REFUND`), công nợ phải thu KH (`CustomerDebt`) & phải trả NCC (`SupplierDebt`) |
| 6 | Employee Service | `backend/employee-service` | `8086` | `employee_db` (MySQL) | Nhân viên Part-time/Full-time, ca làm, đăng ký & duyệt lịch làm, đổi ca/nghỉ phép, chấm công & tính bảng lương |

**Frontend Web App:** `frontend/` (ReactJS 19 + Vite, chạy tại `http://localhost:5173`).

---

## 2. Cơ chế giao tiếp giữa các Microservices

### A. Giao tiếp đồng bộ (Synchronous — `RestClient`)
- `Order Service (8082)` ──▶ `Product Service (8081)`: lấy thông tin & giá sản phẩm khi tạo đơn.
- `Order Service (8082)` ──▶ `Inventory Service (8083)`: kiểm tra số lượng tồn kho trước khi đặt hàng.
- `Order Service (8082)` ──▶ `Customer Service (8084)`: kiểm tra & quy đổi điểm thưởng giảm giá hóa đơn.
- `Inventory Service (8083)` ──▶ `Product Service (8081)`: đồng bộ sản phẩm & kiểm tra thông tin Nhà cung cấp khi lập phiếu nhập.

### B. Giao tiếp bất đồng bộ (Asynchronous — `RabbitMQ`)
- `order.exchange` (`DirectExchange`):
  - `inventory.deduct` ──▶ `inventory.queue` (`InventoryService`): trừ tồn kho tự động và ghi lịch sử `EXPORT`.
  - `inventory.restore` ──▶ `inventory.restore.queue` (`InventoryService`): hoàn tồn kho tự động khi hủy đơn hàng và ghi lịch sử `RESTORE`.
  - `customer.points` ──▶ `customer.points.queue` (`CustomerService`): trừ điểm đổi (`REDEEM`) và cộng điểm tích lũy (`EARN`).
  - `payment.order` ──▶ `payment.order.queue` (`PaymentDebtService`): ghi phiếu thu (`SALE_RECEIPT`) & tạo công nợ khách hàng nếu trả thiếu.
  - `payment.order.cancel` ──▶ `payment.order.cancel.queue` (`PaymentDebtService`): đóng công nợ chưa thu & hủy giao dịch chờ khi hủy đơn.
- `inventory.exchange` (`DirectExchange`):
  - `payment.import` ──▶ `payment.import.queue` (`PaymentDebtService`): ghi phiếu chi nhập hàng (`PURCHASE_PAYMENT`) & công nợ phải trả NCC nếu còn nợ.
- `employee.exchange` (`DirectExchange`):
  - `payment.salary` ──▶ `payment.salary.queue` (`PaymentDebtService`): ghi nhận phiếu chi trả lương nhân viên (`SALARY_PAY`).
- `email.queue`: hàng đợi thông báo xác nhận / trạng thái đơn hàng.

---

## 3. Sơ đồ kiến trúc hệ thống (MITHORA MART V2)

```mermaid
flowchart TB
    Client["Frontend ReactJS (Port 5173)\nAdmin Portal & Client / Staff Portal"]

    subgraph Services["Backend - Spring Boot Microservices (Java 21)"]
        PS["Product Service\n:8081"]
        OS["Order Service\n:8082"]
        IS["Inventory Service\n:8083"]
        CS["Customer Service\n:8084"]
        PDS["Payment & Debt Service\n:8085"]
        ES["Employee Service\n:8086"]
    end

    subgraph DBs["Databases (Database-per-Service)"]
        DB1[("product_db\n(MySQL)")]
        DB2[("order_db\n(SQL Server)")]
        DB3[("inventory_db\n(MySQL)")]
        DB4[("customer_db\n(MySQL)")]
        DB5[("payment_debt_db\n(MySQL)")]
        DB6[("employee_db\n(MySQL)")]
    end

    MQ["RabbitMQ Message Broker\n(5672 / UI 15672)"]

    Client -- "REST API (HTTP)" --> PS
    Client -- "REST API (HTTP)" --> OS
    Client -- "REST API (HTTP)" --> IS
    Client -- "REST API (HTTP)" --> CS
    Client -- "REST API (HTTP)" --> PDS
    Client -- "REST API (HTTP)" --> ES

    OS -- "RestClient" --> PS
    OS -- "RestClient" --> IS
    OS -- "RestClient" --> CS
    IS -- "RestClient" --> PS

    OS -- "Publish JSON" --> MQ
    IS -- "Publish JSON" --> MQ
    ES -- "Publish JSON" --> MQ
    MQ -- "Consume" --> IS
    MQ -- "Consume" --> CS
    MQ -- "Consume" --> PDS

    PS --- DB1
    OS --- DB2
    IS --- DB3
    CS --- DB4
    PDS --- DB5
    ES --- DB6
```

---

## 4. Tổ chức cấu trúc thư mục & Mock Authentication

```text
NguyenNgocMinhThu-Microservices/
├── backend/                  # 6 Spring Boot Microservices độc lập
│   ├── product-service/
│   ├── order-service/
│   ├── inventory-service/
│   ├── customer-service/
│   ├── payment-debt-service/
│   └── employee-service/
├── frontend/                 # ReactJS + Vite Web App
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/            # admin/ và client/
│       ├── routes/
│       ├── services/         # api.js, authService.js (Mock Auth tập trung), ...
│       └── utils/
├── database/                 # Tập tin SQL khởi tạo & dữ liệu mẫu
├── docs/                     # Tài liệu dự án, sơ đồ, Excel kiểm thử, Postman
├── .gitignore                # Loại trừ .env, target, node_modules, dist, logs
└── README.md
```

- **Mock Authentication tập trung:** Đặt tại `frontend/src/services/authService.js` với danh sách tài khoản giả lập theo vai trò (`Admin`, `Staff`, `Customer`) và hàm `getCurrentUser()`, thuận tiện thay thế bằng Auth Service + Spring Security + JWT ở giai đoạn sau.
