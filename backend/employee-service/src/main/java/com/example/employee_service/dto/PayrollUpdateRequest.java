package com.example.employee_service.dto;

import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record PayrollUpdateRequest(
        @PositiveOrZero BigDecimal allowance,
        @PositiveOrZero BigDecimal bonus,
        @PositiveOrZero BigDecimal deduction
) {}
