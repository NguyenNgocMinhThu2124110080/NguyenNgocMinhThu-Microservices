package com.example.inventory_service.dto;

import java.math.BigDecimal;

/**
 * Record DTO gửi bất đồng bộ từ Inventory Service sang Payment & Debt Service qua RabbitMQ
 * ngay sau khi lập Phiếu nhập hàng (tạo phiếu chi & công nợ phải trả NCC nếu còn nợ).
 */
public record ImportPaymentMessage(
        Long importReceiptId,
        String receiptCode,
        Long supplierId,
        String supplierName,
        BigDecimal totalAmount,
        BigDecimal paidAmount,
        BigDecimal debtAmount,
        String paymentMethod,
        String note
) {}
