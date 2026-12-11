package com.example.product_service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Record DTO nhận dữ liệu thêm/sửa Nhà cung cấp.
 */
public record SupplierRequest(
        @NotBlank(message = "Mã nhà cung cấp không được để trống")
        @Size(max = 50, message = "Mã nhà cung cấp tối đa 50 ký tự")
        String code,

        @NotBlank(message = "Tên nhà cung cấp không được để trống")
        @Size(max = 150, message = "Tên nhà cung cấp tối đa 150 ký tự")
        String name,

        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        String phone,

        @Email(message = "Email không đúng định dạng")
        @Size(max = 100, message = "Email tối đa 100 ký tự")
        String email,

        @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
        String address,

        @Size(max = 255, message = "Danh mục cung cấp tối đa 255 ký tự")
        String suppliedCategories,

        Boolean active
) {}
