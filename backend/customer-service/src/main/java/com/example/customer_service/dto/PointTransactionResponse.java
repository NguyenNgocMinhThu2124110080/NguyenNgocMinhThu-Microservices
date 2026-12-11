package com.example.customer_service.dto;

import java.time.LocalDateTime;

public record PointTransactionResponse(
        Long id,
        Long customerId,
        String customerName,
        Long orderId,
        String type,
        Integer pointsChange,
        Integer balanceAfter,
        String note,
        LocalDateTime createdAt
) {}
