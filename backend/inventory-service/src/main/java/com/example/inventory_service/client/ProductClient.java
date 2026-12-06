package com.example.inventory_service.client;

import com.example.inventory_service.dto.ProductSummary;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

/**
 * Client dùng RestClient gọi đồng bộ sang Product Service (port 8081)
 * để lấy thông tin tên sản phẩm và tồn kho khởi tạo ban đầu.
 */
@Component
public class ProductClient {

    private final RestClient restClient;

    public ProductClient(
            RestClient.Builder builder,
            @Value("${services.product.url}") String url
    ) {
        this.restClient = builder
                .baseUrl(url)
                .build();
    }

    // Lấy thông tin 1 sản phẩm theo ID
    public ProductSummary getById(Long productId) {
        return restClient.get()
                .uri("/api/products/{id}", productId)
                .retrieve()
                .body(ProductSummary.class);
    }

    // Lấy toàn bộ danh sách sản phẩm để đồng bộ kho hàng loạt
    public List<ProductSummary> getAll() {
        return restClient.get()
                .uri("/api/products")
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});
    }
}
