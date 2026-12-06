package com.example.inventory_service.dto;

import java.time.LocalDateTime;

public record InventoryResponse(
        Long id,
        Long productId,
        String productName,
        Integer quantity,
        Integer minThreshold,
        boolean lowStock,
        LocalDateTime updatedAt
) {}
