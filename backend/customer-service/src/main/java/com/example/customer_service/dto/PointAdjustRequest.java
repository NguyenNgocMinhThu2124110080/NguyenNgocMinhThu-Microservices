package com.example.customer_service.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PointAdjustRequest(
        @NotNull(message = "Thiếu mã khách hàng")
        Long customerId,

        @NotNull(message = "Thiếu số điểm điều chỉnh")
        Integer pointsChange,

        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự")
        String note
) {}
