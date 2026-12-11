package com.example.inventory_service.controller;

import com.example.inventory_service.dto.ImportReceiptRequest;
import com.example.inventory_service.dto.ImportReceiptResponse;
import com.example.inventory_service.service.ImportReceiptService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST API quản lý Phiếu nhập hàng từ Nhà cung cấp (port 8083).
 */
@RestController
@RequestMapping("/api/import-receipts")
public class ImportReceiptController {

    private final ImportReceiptService service;

    public ImportReceiptController(ImportReceiptService service) {
        this.service = service;
    }

    @GetMapping
    public List<ImportReceiptResponse> getAll(@RequestParam(required = false) Long supplierId) {
        return service.getAll(supplierId);
    }

    @GetMapping("/{id}")
    public ImportReceiptResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping
    public ResponseEntity<ImportReceiptResponse> create(@Valid @RequestBody ImportReceiptRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }
}
