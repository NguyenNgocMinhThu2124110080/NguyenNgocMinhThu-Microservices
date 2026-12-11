package com.example.inventory_service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Record DTO dùng khi nhân viên kiểm kê / điều chỉnh số lượng tồn thực tế.
 */
public record StockAdjustRequest(
        @NotNull(message = "Thiếu mã sản phẩm")
        Long productId,

        @NotNull(message = "Số lượng thực tế không được để trống")
        @Min(value = 0, message = "Số lượng thực tế không được âm")
        Integer newQuantity,

        @Size(max = 255, message = "Lý do điều chỉnh tối đa 255 ký tự")
        String note
) {}
