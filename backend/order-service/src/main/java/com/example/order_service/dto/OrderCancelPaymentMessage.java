package com.example.order_service.dto;

/**
 * Sự kiện hủy đơn hàng đẩy qua RabbitMQ để Payment & Debt Service đóng công nợ / giao dịch chờ của đơn.
 */
public record OrderCancelPaymentMessage(
        Long orderId,
        String reason
) {}
