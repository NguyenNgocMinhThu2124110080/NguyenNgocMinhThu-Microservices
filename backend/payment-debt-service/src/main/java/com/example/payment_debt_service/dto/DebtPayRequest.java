package com.example.payment_debt_service.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record DebtPayRequest(
        @NotNull(message = "Thiếu số tiền thanh toán")
        @DecimalMin(value = "0.0", inclusive = false, message = "Số tiền thanh toán phải lớn hơn 0")
        BigDecimal amount,

        String method,

        @Size(max = 255)
        String note
) {}
