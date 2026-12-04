package com.example.order_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OrderStatusRequest(
        @NotBlank(message = "Trạng thái đơn hàng không được để trống")
        @Size(max = 30, message = "Trạng thái đơn hàng tối đa 30 ký tự")
        String status
) {}
