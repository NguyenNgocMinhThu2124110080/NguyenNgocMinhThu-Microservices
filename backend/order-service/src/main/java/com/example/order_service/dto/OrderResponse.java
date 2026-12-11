package com.example.order_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String customerName,
        String customerPhone,
        String shippingAddress,
        String paymentMethod,
        BigDecimal totalAmount,
        String status,
        String notes,
        LocalDateTime orderDate,
        List<OrderItemResponse> items,
        Long customerId,
        String orderChannel,
        Integer usedPoints,
        BigDecimal discountAmount,
        BigDecimal finalAmount,
        BigDecimal paidAmount
) {
    public record OrderItemResponse(
            Long id,
            Long productId,
            String productName,
            BigDecimal price,
            Integer quantity,
            BigDecimal subtotal
    ) {}
}
