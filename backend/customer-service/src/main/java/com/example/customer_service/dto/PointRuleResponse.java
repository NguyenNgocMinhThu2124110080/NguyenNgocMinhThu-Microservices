package com.example.customer_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PointRuleResponse(
        Long id,
        BigDecimal earnUnitAmount,
        Integer earnPointsPerUnit,
        BigDecimal redeemValuePerPoint,
        Integer minRedeemPoints,
        LocalDateTime updatedAt
) {}
