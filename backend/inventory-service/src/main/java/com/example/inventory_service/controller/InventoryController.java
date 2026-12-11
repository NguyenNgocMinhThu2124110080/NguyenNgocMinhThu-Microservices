package com.example.inventory_service.controller;

import com.example.inventory_service.dto.InventoryRequest;
import com.example.inventory_service.dto.InventoryResponse;
import com.example.inventory_service.dto.StockAdjustRequest;
import com.example.inventory_service.dto.StockImportRequest;
import com.example.inventory_service.dto.StockTransactionResponse;
import com.example.inventory_service.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST API quản lý tồn kho của Inventory Service (port 8083).
 * Vừa phục vụ giao diện/Postman quản lý kho, vừa cung cấp API cho Order Service
 * gọi đồng bộ qua RestClient để kiểm tra số lượng tồn trước khi tạo đơn.
 */
@RestController
@RequestMapping("/api/inventories")
public class InventoryController {

    private final InventoryService service;

    public InventoryController(InventoryService service) {
        this.service = service;
    }

    @GetMapping
    public List<InventoryResponse> getAll(
            @RequestParam(required = false) Boolean lowStock,
            @RequestParam(required = false) String search) {
        return service.getAll(lowStock, search);
    }

    @GetMapping("/alerts")
    public Map<String, Object> getStockAlerts() {
        return service.getStockAlerts();
    }

    // Lấy bản ghi tồn kho theo ID dòng kho
    @GetMapping("/{id}")
    public InventoryResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    // Lấy tồn kho theo productId (Order Service gọi endpoint này qua RestClient)
    // Nếu kho chưa có sản phẩm này, hệ thống tự đồng bộ từ Product Service sang
    @GetMapping("/product/{productId}")
    public InventoryResponse getByProductId(@PathVariable Long productId) {
        return service.getByProductId(productId);
    }

    // Xem lịch sử biến động kho (INIT: khởi tạo, IMPORT: nhập kho, EXPORT: xuất kho cho đơn hàng, ADJUST: chỉnh tay)
    @GetMapping("/transactions")
    public List<StockTransactionResponse> getTransactions(@RequestParam(required = false) Long productId) {
        return service.getTransactions(productId);
    }

    // Tạo mới bản ghi tồn kho cho sản phẩm
    @PostMapping
    public ResponseEntity<InventoryResponse> create(@Valid @RequestBody InventoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    // Cập nhật thủ công số lượng hoặc ngưỡng cảnh báo tồn kho
    @PutMapping("/{id}")
    public InventoryResponse update(@PathVariable Long id, @Valid @RequestBody InventoryRequest request) {
        return service.update(id, request);
    }

    // Nhập thêm hàng vào kho và ghi lịch sử IMPORT
    @PostMapping("/import")
    public InventoryResponse importStock(@Valid @RequestBody StockImportRequest request) {
        return service.importStock(request);
    }

    // Kiểm kê / điều chỉnh số lượng tồn thực tế và ghi lịch sử ADJUST
    @PostMapping("/adjust")
    public InventoryResponse adjustStock(@Valid @RequestBody StockAdjustRequest request) {
        return service.adjustStock(request);
    }

    // Đồng bộ thủ công toàn bộ sản phẩm từ Product Service (8081) vào bảng tồn kho
    @PostMapping("/sync")
    public Map<String, Object> syncFromProducts() {
        int synced = service.syncFromProductService();
        return Map.of("message", "Đã đồng bộ tồn kho từ Product Service", "syncedCount", synced);
    }

    // Xóa bản ghi tồn kho theo ID
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
