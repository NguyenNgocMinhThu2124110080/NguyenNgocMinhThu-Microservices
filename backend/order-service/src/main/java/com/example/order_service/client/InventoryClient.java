package com.example.order_service.client;

import com.example.order_service.dto.InventoryResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * RestClient gọi đồng bộ (HTTP GET) sang Inventory Service (port 8083)
 * để kiểm tra số lượng tồn kho hiện có trước khi cho phép đặt hàng.
 */
@Component
public class InventoryClient {

    private final RestClient restClient;

    public InventoryClient(
            RestClient.Builder builder,
            @Value("${services.inventory.url}") String inventoryServiceUrl) {
        // Lấy địa chỉ gốc từ application.properties (http://localhost:8083)
        this.restClient = builder.baseUrl(inventoryServiceUrl).build();
    }

    /**
     * Gọi API GET /api/inventories/product/{productId} bên Inventory Service.
     */
    public InventoryResponse getByProductId(Long productId) {
        return restClient.get()
                .uri("/api/inventories/product/{productId}", productId)
                .retrieve()
                .body(InventoryResponse.class);
    }
}
