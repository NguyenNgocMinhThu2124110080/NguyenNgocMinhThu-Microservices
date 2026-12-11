package com.example.employee_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record StaffRequestDto(
        @NotNull(message = "Thiếu mã nhân viên")
        Long employeeId,

        @NotBlank(message = "Thiếu loại yêu cầu")
        String type,

        @NotNull(message = "Vui lòng chọn ngày")
        LocalDate workDate,

        Long shiftId,
        String swapWithEmployeeName,

        @NotBlank(message = "Vui lòng nhập lý do")
        String reason
) {}
