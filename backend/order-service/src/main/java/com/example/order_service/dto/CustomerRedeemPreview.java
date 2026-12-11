package com.example.order_service.dto;

import java.math.BigDecimal;

public record CustomerRedeemPreview(
        Long customerId,
        String customerName,
        String phone,
        Integer currentPoints,
        Integer pointsToUse,
        BigDecimal discountAmount
) {}
