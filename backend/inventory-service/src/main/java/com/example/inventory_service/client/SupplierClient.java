package com.example.inventory_service.client;

import com.example.inventory_service.dto.SupplierSummary;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

/**
 * RestClient gọi đồng bộ sang Product Service (8081) lấy thông tin Nhà cung cấp.
 */
@Component
public class SupplierClient {

    private final RestClient restClient;

    public SupplierClient(
            RestClient.Builder builder,
            @Value("${services.product.url}") String url) {
        this.restClient = builder.baseUrl(url).build();
    }

    public SupplierSummary getById(Long id) {
        return restClient.get()
                .uri("/api/suppliers/{id}", id)
                .retrieve()
                .body(SupplierSummary.class);
    }

    public List<SupplierSummary> getAll() {
        return restClient.get()
                .uri("/api/suppliers")
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});
    }
}
