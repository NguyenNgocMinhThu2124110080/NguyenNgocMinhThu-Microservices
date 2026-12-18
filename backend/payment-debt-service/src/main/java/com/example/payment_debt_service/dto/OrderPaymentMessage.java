package com.example.payment_debt_service.dto;

import java.math.BigDecimal;

public record OrderPaymentMessage(
        Long orderId,
        Long customerId,
        String customerName,
        String customerPhone,
        BigDecimal totalAmount,
        BigDecimal paidAmount,
        String paymentMethod,
        String orderChannel,
        String note
) {}
