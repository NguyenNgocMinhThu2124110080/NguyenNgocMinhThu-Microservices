package com.example.order_service.dto;

import java.math.BigDecimal;

/**
 * Sự kiện hoàn/thu hồi điểm thưởng gửi sang Customer Service qua RabbitMQ khi đơn hàng bị hủy.
 */
public record OrderCancelPointsMessage(
        Long orderId,
        Long customerId,
        String customerPhone,
        BigDecimal finalAmount
) {}
