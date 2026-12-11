package com.example.payment_debt_service.dto;

import java.math.BigDecimal;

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
