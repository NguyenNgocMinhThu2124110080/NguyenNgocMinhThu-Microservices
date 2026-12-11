package com.example.customer_service.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record PointRuleRequest(
        @NotNull(message = "Mức chi tiêu quy đổi điểm không được trống")
        @DecimalMin(value = "1000", message = "Mức chi tiêu tối thiểu 1.000 đ")
        BigDecimal earnUnitAmount,

        @NotNull
        @Min(value = 1, message = "Số điểm cộng mỗi mức phải >= 1")
        Integer earnPointsPerUnit,

        @NotNull
        @DecimalMin(value = "100", message = "Giá trị 1 điểm đổi tối thiểu 100 đ")
        BigDecimal redeemValuePerPoint,

        @NotNull
        @Min(value = 1, message = "Số điểm đổi tối thiểu >= 1")
        Integer minRedeemPoints
) {}
