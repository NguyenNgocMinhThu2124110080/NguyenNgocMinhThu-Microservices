package com.example.customer_service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record RedeemPreviewRequest(
        Long customerId,
        String phone,
        @NotNull @Min(value = 1, message = "Số điểm sử dụng phải >= 1")
        Integer pointsToUse
) {}
