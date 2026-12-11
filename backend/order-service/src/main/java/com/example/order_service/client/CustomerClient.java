package com.example.order_service.client;

import com.example.order_service.dto.CustomerRedeemPreview;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.HashMap;
import java.util.Map;

/**
 * RestClient gọi đồng bộ sang Customer Service (8084) để kiểm tra điểm thưởng & tính tiền giảm giá.
 */
@Component
public class CustomerClient {

    private final RestClient restClient;

    public CustomerClient(
            RestClient.Builder builder,
            @Value("${services.customer.url}") String customerServiceUrl) {
        this.restClient = builder.baseUrl(customerServiceUrl).build();
    }

    public CustomerRedeemPreview previewRedeem(Long customerId, String phone, Integer pointsToUse) {
        Map<String, Object> body = new HashMap<>();
        if (customerId != null) body.put("customerId", customerId);
        if (phone != null) body.put("phone", phone);
        body.put("pointsToUse", pointsToUse);

        return restClient.post()
                .uri("/api/customers/points/preview-redeem")
                .body(body)
                .retrieve()
                .body(CustomerRedeemPreview.class);
    }
}
