package com.example.inventory_service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record ImportReceiptRequest(
        @NotNull(message = "Vui lòng chọn nhà cung cấp")
        Long supplierId,

        @PositiveOrZero(message = "Số tiền đã trả không được âm")
        BigDecimal paidAmount,

        String paymentMethod,

        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự")
        String note,

        @NotEmpty(message = "Phiếu nhập phải có ít nhất 1 sản phẩm")
        List<@NotNull @Valid ImportItemRequest> items
) {
    public record ImportItemRequest(
            @NotNull(message = "Thiếu mã sản phẩm")
            @Positive(message = "Mã sản phẩm không hợp lệ")
            Long productId,

            @NotNull(message = "Thiếu số lượng nhập")
            @Min(value = 1, message = "Số lượng nhập phải >= 1")
            Integer quantity,

            @NotNull(message = "Thiếu đơn giá nhập")
            @DecimalMin(value = "0.0", inclusive = false, message = "Đơn giá nhập phải lớn hơn 0")
            BigDecimal unitPrice
    ) {}
}
