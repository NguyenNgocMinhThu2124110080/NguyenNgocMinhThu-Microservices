package com.example.employee_service.dto;

import java.time.LocalTime;

public record WorkShiftResponse(
        Long id,
        String name,
        LocalTime startTime,
        LocalTime endTime,
        Integer requiredStaff,
        String description
) {}
