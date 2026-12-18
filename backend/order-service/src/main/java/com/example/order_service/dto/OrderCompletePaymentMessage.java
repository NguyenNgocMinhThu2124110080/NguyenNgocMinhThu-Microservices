package com.example.order_service.dto;

import java.math.BigDecimal;

/**
 * Sự kiện xác nhận đã thu tiền (dành cho đơn COD) gửi sang Payment & Debt Service khi đơn chuyển sang COMPLETED.
 */
public record OrderCompletePaymentMessage(
        Long orderId,
        BigDecimal collectedAmount,
        String paymentMethod
) {}
