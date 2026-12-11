package com.example.employee_service.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ShiftRegistrationResponse(
        Long id,
        Long employeeId,
        String employeeName,
        Long shiftId,
        String shiftName,
        LocalDate workDate,
        String status,
        String rejectReason,
        LocalDateTime createdAt
) {}
