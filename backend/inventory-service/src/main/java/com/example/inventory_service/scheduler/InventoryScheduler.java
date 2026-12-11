package com.example.inventory_service.scheduler;

import com.example.inventory_service.config.RabbitMQConfig;
import com.example.inventory_service.dto.EmailNotificationMessage;
import com.example.inventory_service.dto.InventoryResponse;
import com.example.inventory_service.service.InventoryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Tác vụ định kỳ (@Scheduled) kiểm tra sản phẩm sắp hết / hết hàng và gửi cảnh báo qua RabbitMQ.
 */
@Component
public class InventoryScheduler {

    private static final Logger log = LoggerFactory.getLogger(InventoryScheduler.class);

    private final InventoryService inventoryService;
    private final RabbitTemplate rabbitTemplate;

    public InventoryScheduler(InventoryService inventoryService, RabbitTemplate rabbitTemplate) {
        this.inventoryService = inventoryService;
        this.rabbitTemplate = rabbitTemplate;
    }

    @Scheduled(initialDelay = 45_000, fixedRateString = "${app.scheduler.low-stock-ms:3600000}")
    public void checkLowAndOutOfStockProducts() {
        List<InventoryResponse> alertItems = inventoryService.getAll(true, null);
        if (alertItems.isEmpty()) {
            log.info("[Scheduler] Tồn kho ổn định, chưa có mặt hàng dưới ngưỡng cảnh báo.");
            return;
        }

        long outCount = alertItems.stream().filter(i -> i.quantity() <= 0).count();
        long lowCount = alertItems.size() - outCount;
        String previewNames = alertItems.stream()
                .limit(5)
                .map(i -> i.productName() + " (còn " + i.quantity() + ")")
                .collect(Collectors.joining(", "));

        String messageText = String.format(
                "Cảnh báo kho: %d sản phẩm hết hàng, %d sản phẩm sắp hết. Chi tiết: %s",
                outCount, lowCount, previewNames
        );
        log.warn("[Scheduler] {}", messageText);

        try {
            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.EMAIL_QUEUE,
                    new EmailNotificationMessage(
                            "kho@mithoramart.vn",
                            "Quản lý Kho MITHORA MART",
                            "Cảnh báo tồn kho định kỳ",
                            messageText
                    )
            );
        } catch (Exception ex) {
            log.warn("[Scheduler] Chưa gửi được cảnh báo kho sang RabbitMQ: {}", ex.getMessage());
        }
    }
}
