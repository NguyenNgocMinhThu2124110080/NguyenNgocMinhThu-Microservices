package com.example.order_service.dto;

import java.math.BigDecimal;

public record CustomerPointsMessage(
        Long orderId,
        Long customerId,
        String customerName,
        String customerPhone,
        BigDecimal finalAmount,
        Integer usedPoints
) {}
