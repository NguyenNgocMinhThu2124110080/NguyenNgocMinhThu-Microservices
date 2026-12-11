package com.example.inventory_service.dto;

public record EmailNotificationMessage(
        String to,
        String customerName,
        String subject,
        String content
) {}
