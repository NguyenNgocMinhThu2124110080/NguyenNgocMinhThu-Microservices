package com.example.inventory_service.dto;

import java.util.List;

/**
 * Record DTO mô tả cấu trúc JSON nhận từ RabbitMQ (Order Service gửi sang).
 * Các tên trường phải khớp với OrderStockMessage bên phía Order Service.
 */
public record OrderStockMessage(
        Long orderId,              // Mã đơn hàng vừa được tạo ở Order Service
        String customerName,       // Tên khách hàng đặt đơn
        List<OrderStockItem> items // Danh sách sản phẩm và số lượng cần trừ kho
) {
    public record OrderStockItem(
            Long productId,        // Mã sản phẩm cần xuất kho
            Integer quantity       // Số lượng cần trừ (phải > 0)
    ) {}
}
