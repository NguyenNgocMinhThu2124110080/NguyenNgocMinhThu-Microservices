package com.example.inventory_service.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record InventoryRequest(
        @NotNull(message = "ID sản phẩm không được để trống")
        Long productId,

        @Size(max = 150, message = "Tên sản phẩm tối đa 150 ký tự")
        String productName,

        @NotNull(message = "Số lượng tồn kho không được để trống")
        @PositiveOrZero(message = "Số lượng tồn kho không được âm")
        Integer quantity,

        @PositiveOrZero(message = "Ngưỡng cảnh báo không được âm")
        Integer minThreshold
) {}
