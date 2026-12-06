package com.example.inventory_service.dto;

import java.time.LocalDateTime;

public record StockTransactionResponse(
        Long id,
        Long productId,
        String productName,
        Long orderId,
        String type,
        Integer quantityChange,
        Integer remainingQuantity,
        String note,
        LocalDateTime createdAt
) {}
