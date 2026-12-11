package com.example.customer_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CustomerResponse(
        Long id,
        String fullName,
        String phone,
        String email,
        String address,
        Integer points,
        BigDecimal totalSpent,
        String tier,
        Boolean active,
        LocalDateTime createdAt
) {}
