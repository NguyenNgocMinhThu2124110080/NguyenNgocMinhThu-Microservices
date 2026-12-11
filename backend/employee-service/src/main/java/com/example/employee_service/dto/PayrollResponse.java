package com.example.employee_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PayrollResponse(
        Long id,
        Long employeeId,
        String employeeName,
        String contractType,
        String month,
        Double totalHours,
        Double overtimeHours,
        BigDecimal basePay,
        BigDecimal allowance,
        BigDecimal bonus,
        BigDecimal deduction,
        BigDecimal netSalary,
        String status,
        LocalDateTime createdAt
) {}
