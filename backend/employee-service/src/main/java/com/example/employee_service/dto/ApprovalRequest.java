package com.example.employee_service.dto;

import jakarta.validation.constraints.NotBlank;

public record ApprovalRequest(
        @NotBlank(message = "Thiếu trạng thái duyệt")
        String status,
        String note
) {}
