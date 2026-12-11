package com.example.product_service.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record ProductRequest(
        @NotBlank(message = "Tên sản phẩm không được để trống")
        @Size(max = 150, message = "Tên sản phẩm tối đa 150 ký tự")
        String name,

        @NotNull(message = "Giá không được để trống")
        @Positive(message = "Giá phải lớn hơn 0")
        BigDecimal price,

        @NotNull(message = "Số lượng tồn không được để trống")
        @PositiveOrZero(message = "Số lượng tồn không được âm")
        Integer quantity,

        String description,

        @Size(max = 500, message = "Đường dẫn hình ảnh tối đa 500 ký tự")
        String imageUrl,

        List<@Size(max = 500, message = "Đường dẫn ảnh tối đa 500 ký tự") String> imageUrls,

        Boolean status,

        @NotNull(message = "ID loại sản phẩm không được để trống")
        Long categoryId,

        @NotNull(message = "ID thương hiệu không được để trống")
        Long brandId,

        @Size(max = 60, message = "Mã SKU tối đa 60 ký tự")
        String sku,

        @PositiveOrZero(message = "Giá nhập không được âm")
        BigDecimal importPrice,

        Long supplierId
) {}
