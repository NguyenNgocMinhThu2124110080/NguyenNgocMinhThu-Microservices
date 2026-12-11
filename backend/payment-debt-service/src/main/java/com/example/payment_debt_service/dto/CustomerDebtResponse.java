package com.example.payment_debt_service.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record CustomerDebtResponse(
        Long id,
        Long orderId,
        Long customerId,
        String customerName,
        String customerPhone,
        BigDecimal totalAmount,
        BigDecimal paidAmount,
        BigDecimal remainingAmount,
        LocalDate dueDate,
        String status,
        String note,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
