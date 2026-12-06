package com.example.order_service.dto;

import java.util.List;

/**
 * Record DTO chứa dữ liệu JSON gửi qua RabbitMQ để Inventory Service trừ kho sau khi đặt đơn.
 */
public record OrderStockMessage(
        Long orderId,              // Mã đơn hàng vừa tạo trong order_db
        String customerName,       // Tên khách hàng đặt đơn
        List<OrderStockItem> items // Danh sách sản phẩm và số lượng cần xuất kho
) {
    public record OrderStockItem(
            Long productId,        // Mã sản phẩm
            Integer quantity       // Tổng số lượng cần trừ trong đơn
    ) {}
}
