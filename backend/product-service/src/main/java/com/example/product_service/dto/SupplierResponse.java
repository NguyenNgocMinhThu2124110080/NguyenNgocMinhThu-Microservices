package com.example.product_service.dto;

public record SupplierResponse(
        Long id,
        String code,
        String name,
        String phone,
        String email,
        String address,
        String suppliedCategories,
        Boolean active
) {}
