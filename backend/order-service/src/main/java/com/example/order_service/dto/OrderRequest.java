package com.example.order_service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record OrderRequest(

        @NotBlank(message = "Tên khách hàng không được để trống")
        @Size(max = 100, message = "Tên khách hàng tối đa 100 ký tự")
        String customerName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        String customerPhone,

        @NotBlank(message = "Địa chỉ nhận hàng không được để trống")
        @Size(max = 255, message = "Địa chỉ nhận hàng tối đa 255 ký tự")
        String shippingAddress,

        String paymentMethod,

        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự")
        String notes,

        @NotEmpty(message = "Đơn hàng phải có sản phẩm")
        List<@NotNull @Valid OrderItemRequest> items,

        Long customerId,

        @Min(value = 0, message = "Số điểm đổi không được âm")
        Integer usedPoints,

        @PositiveOrZero(message = "Giảm giá không được âm")
        BigDecimal discountAmount,

        @PositiveOrZero(message = "Số tiền thanh toán trước không được âm")
        BigDecimal paidAmount,

        @Size(max = 20)
        String orderChannel
) {}
