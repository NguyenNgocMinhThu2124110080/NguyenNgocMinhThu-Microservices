package com.example.inventory_service.dto;

public record ProductSummary(
        Long id,
        String name,
        Integer quantity,
        Boolean status
) {}
