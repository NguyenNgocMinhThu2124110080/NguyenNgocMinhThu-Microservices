package com.example.inventory_service.dto;

public record SupplierSummary(
        Long id,
        String code,
        String name,
        String phone,
        Boolean active
) {}
