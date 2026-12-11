package com.example.employee_service.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalTime;

public record AttendanceActionRequest(
        @NotNull(message = "Thiếu mã nhân viên")
        Long employeeId,
        Long shiftId,
        LocalDate workDate,
        LocalTime customTime,
        String note
) {}
