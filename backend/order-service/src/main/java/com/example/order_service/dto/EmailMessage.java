package com.example.order_service.dto;

public record EmailMessage(
        String to,
        String customerName,
        String subject,
        String content
) {}
