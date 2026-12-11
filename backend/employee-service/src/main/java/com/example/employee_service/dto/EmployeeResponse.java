package com.example.employee_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record EmployeeResponse(
        Long id,
        String code,
        String fullName,
        String phone,
        String email,
        String role,
        String contractType,
        BigDecimal hourlyRate,
        BigDecimal monthlySalary,
        Boolean active,
        LocalDateTime createdAt
) {}
