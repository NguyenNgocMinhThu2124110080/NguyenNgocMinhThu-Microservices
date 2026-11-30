package com.example.order_service.dto;

import jakarta.validation.constraints.*;

public record OrderItemRequest(

        @NotNull
        @Positive
        Long productId,

        @NotNull
        @Min(value = 1, message = "Số lượng phải lớn hơn 0")
        Integer quantity
) {}
