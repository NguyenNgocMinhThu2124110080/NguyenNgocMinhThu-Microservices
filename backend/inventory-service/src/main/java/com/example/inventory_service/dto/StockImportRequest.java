package com.example.inventory_service.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record StockImportRequest(
        @NotNull(message = "ID sản phẩm không được để trống")
        Long productId,

        @NotNull(message = "Số lượng nhập không được để trống")
        @Positive(message = "Số lượng nhập phải lớn hơn 0")
        Integer quantity,

        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự")
        String note
) {}
