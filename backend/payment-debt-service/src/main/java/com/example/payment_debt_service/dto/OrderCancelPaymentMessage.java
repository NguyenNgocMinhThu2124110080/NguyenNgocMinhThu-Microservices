package com.example.payment_debt_service.dto;

public record OrderCancelPaymentMessage(
        Long orderId,
        String reason
) {}
