package com.example.payment_debt_service.dto;

public record EmailNotificationMessage(
        String to,
        String customerName,
        String subject,
        String content
) {}
