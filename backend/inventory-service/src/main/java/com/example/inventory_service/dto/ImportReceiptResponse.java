package com.example.inventory_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record ImportReceiptResponse(
        Long id,
        String receiptCode,
        Long supplierId,
        String supplierName,
        BigDecimal totalAmount,
        BigDecimal paidAmount,
        BigDecimal debtAmount,
        String paymentMethod,
        String status,
        String note,
        LocalDateTime createdAt,
        List<ImportItemResponse> items
) {
    public record ImportItemResponse(
            Long id,
            Long productId,
            String productName,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal subtotal
    ) {}
}
