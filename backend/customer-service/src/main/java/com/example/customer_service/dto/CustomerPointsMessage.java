package com.example.customer_service.dto;

import java.math.BigDecimal;

/**
 * Message JSON nhận từ Order Service qua RabbitMQ để xử lý trừ điểm đổi và cộng điểm tích lũy.
 */
public record CustomerPointsMessage(
        Long orderId,
        Long customerId,
        String customerName,
        String customerPhone,
        BigDecimal finalAmount,
        Integer usedPoints
) {}
