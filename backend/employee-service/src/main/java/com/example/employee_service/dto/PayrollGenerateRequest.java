package com.example.employee_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record PayrollGenerateRequest(
        @NotBlank(message = "Vui lòng chọn tháng (YYYY-MM)")
        String month,

        @PositiveOrZero(message = "Phụ cấp không được âm")
        BigDecimal defaultAllowance
) {}
