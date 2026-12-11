package com.example.payment_debt_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long id,
        String transactionCode,
        String direction,
        String category,
        String method,
        String status,
        BigDecimal amount,
        Long referenceId,
        String partnerName,
        String partnerPhone,
        String qrPayload,
        String note,
        LocalDateTime createdAt
) {}
