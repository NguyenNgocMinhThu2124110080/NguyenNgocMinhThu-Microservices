package com.example.payment_debt_service.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record PaymentRequest(
        @NotBlank(message = "Thiếu loại thu/chi (IN hoặc OUT)")
        String direction,

        @NotBlank(message = "Thiếu danh mục giao dịch")
        String category,

        @NotBlank(message = "Thiếu phương thức thanh toán")
        String method,

        @NotNull(message = "Thiếu số tiền")
        @DecimalMin(value = "0.0", inclusive = false, message = "Số tiền phải lớn hơn 0")
        BigDecimal amount,

        Long referenceId,
        String partnerName,
        String partnerPhone,

        @Size(max = 255)
        String note
) {}
