package com.example.employee_service.dto;

import java.math.BigDecimal;

public record SalaryPaymentMessage(
        Long payrollId,
        Long employeeId,
        String employeeName,
        String month,
        BigDecimal netSalary,
        String note
) {}
