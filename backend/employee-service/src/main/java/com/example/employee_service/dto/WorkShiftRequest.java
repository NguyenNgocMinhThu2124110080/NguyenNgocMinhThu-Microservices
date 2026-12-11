package com.example.employee_service.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;

public record WorkShiftRequest(
        @NotBlank(message = "Tên ca làm không được trống")
        String name,

        @NotNull(message = "Giờ bắt đầu không được trống")
        LocalTime startTime,

        @NotNull(message = "Giờ kết thúc không được trống")
        LocalTime endTime,

        @NotNull
        @Min(value = 1, message = "Số nhân viên cần >= 1")
        Integer requiredStaff,

        String description
) {}
