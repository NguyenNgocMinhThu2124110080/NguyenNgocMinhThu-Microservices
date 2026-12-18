package com.example.customer_service.dto;

import java.math.BigDecimal;

/**
 * Message JSON nhận từ Order Service khi đơn hàng bị hủy:
 * hoàn lại điểm khách đã đổi (REDEEM) và thu hồi điểm đã cộng (EARN) của đơn đó.
 */
public record OrderCancelPointsMessage(
        Long orderId,
        Long customerId,
        String customerPhone,
        BigDecimal finalAmount
) {}
