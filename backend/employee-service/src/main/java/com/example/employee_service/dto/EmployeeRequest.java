package com.example.employee_service.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record EmployeeRequest(
        @NotBlank(message = "Mã nhân viên không được trống")
        @Size(max = 30)
        String code,

        @NotBlank(message = "Họ tên không được trống")
        @Size(max = 120)
        String fullName,

        @NotBlank(message = "Số điện thoại không được trống")
        @Size(max = 20)
        String phone,

        @Email(message = "Email không hợp lệ")
        String email,

        @NotBlank(message = "Vui lòng chọn vai trò")
        String role,

        @NotBlank(message = "Vui lòng chọn loại hợp đồng")
        String contractType,

        @PositiveOrZero(message = "Lương giờ không được âm")
        BigDecimal hourlyRate,

        @PositiveOrZero(message = "Lương tháng không được âm")
        BigDecimal monthlySalary,

        Boolean active
) {}
