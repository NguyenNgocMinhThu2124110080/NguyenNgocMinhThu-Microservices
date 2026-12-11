package com.example.employee_service.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record AttendanceResponse(
        Long id,
        Long employeeId,
        String employeeName,
        LocalDate workDate,
        Long shiftId,
        String shiftName,
        LocalTime checkInTime,
        LocalTime checkOutTime,
        Integer lateMinutes,
        Integer earlyLeaveMinutes,
        Double overtimeHours,
        Double workedHours,
        String status,
        String note
) {}
