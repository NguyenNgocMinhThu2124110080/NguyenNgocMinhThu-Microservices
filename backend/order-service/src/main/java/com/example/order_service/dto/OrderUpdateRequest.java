package com.example.order_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OrderUpdateRequest(
        @NotBlank(message = "Tên khách hàng không được để trống")
        @Size(max = 100, message = "Tên khách hàng tối đa 100 ký tự")
        String customerName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        String customerPhone,

        @NotBlank(message = "Địa chỉ giao hàng không được để trống")
        @Size(max = 255, message = "Địa chỉ giao hàng tối đa 255 ký tự")
        String shippingAddress,

        @Size(max = 50, message = "Phương thức thanh toán tối đa 50 ký tự")
        String paymentMethod,

        @Size(max = 30, message = "Trạng thái đơn hàng tối đa 30 ký tự")
        String status,

        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự")
        String notes
) {}
