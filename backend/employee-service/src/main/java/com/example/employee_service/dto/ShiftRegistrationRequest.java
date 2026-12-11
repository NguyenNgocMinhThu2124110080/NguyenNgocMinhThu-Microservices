package com.example.employee_service.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record ShiftRegistrationRequest(
        @NotNull(message = "Thiếu mã nhân viên")
        Long employeeId,

        @NotNull(message = "Thiếu mã ca làm")
        Long shiftId,

        @NotNull(message = "Vui lòng chọn ngày làm việc")
        LocalDate workDate
) {}
