package com.example.employee_service.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record StaffRequestResponse(
        Long id,
        Long employeeId,
        String employeeName,
        String type,
        LocalDate workDate,
        Long shiftId,
        String shiftName,
        String swapWithEmployeeName,
        String reason,
        String status,
        String managerNote,
        LocalDateTime createdAt
) {}
