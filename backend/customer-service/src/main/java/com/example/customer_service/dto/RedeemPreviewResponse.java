package com.example.customer_service.dto;

import java.math.BigDecimal;

public record RedeemPreviewResponse(
        Long customerId,
        String customerName,
        String phone,
        Integer currentPoints,
        Integer pointsToUse,
        BigDecimal discountAmount
) {}
