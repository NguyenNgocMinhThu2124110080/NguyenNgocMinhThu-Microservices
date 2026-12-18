package com.example.payment_debt_service.dto;

import java.math.BigDecimal;

/**
 * Sự kiện xác nhận đã thu tiền (dành cho đơn COD) khi Order Service chuyển đơn sang COMPLETED.
 */
public record OrderCompletePaymentMessage(
        Long orderId,
        BigDecimal collectedAmount,
        String paymentMethod
) {}
