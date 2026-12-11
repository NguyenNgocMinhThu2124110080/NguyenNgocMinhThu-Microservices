package com.example.inventory_service.messaging;

import com.example.inventory_service.config.RabbitMQConfig;
import com.example.inventory_service.dto.OrderStockMessage;
import com.example.inventory_service.service.InventoryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/**
 * Consumer lắng nghe hàng đợi trừ kho (inventory.queue) và hoàn kho khi hủy đơn (inventory.restore.queue).
 */
@Component
public class InventoryConsumer {

    private static final Logger log = LoggerFactory.getLogger(InventoryConsumer.class);

    private final InventoryService inventoryService;

    public InventoryConsumer(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @RabbitListener(queues = RabbitMQConfig.INVENTORY_QUEUE)
    public void receiveDeductStockMessage(OrderStockMessage message) {
        log.info("[Thread: {}] Nhận yêu cầu xuất kho cho đơn #{}",
                Thread.currentThread().getName(), message != null ? message.orderId() : null);

        try {
            inventoryService.deductStockForOrder(message);
            log.info("Đã trừ tồn kho thành công cho đơn #{}", message.orderId());
        } catch (Exception ex) {
            log.error("Lỗi xử lý message xuất kho đơn #{}: {}",
                    message != null ? message.orderId() : null, ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }

    @RabbitListener(queues = RabbitMQConfig.INVENTORY_RESTORE_QUEUE)
    public void receiveRestoreStockMessage(OrderStockMessage message) {
        log.info("[Thread: {}] Nhận yêu cầu hoàn kho do hủy đơn #{}",
                Thread.currentThread().getName(), message != null ? message.orderId() : null);

        try {
            inventoryService.restoreStockForOrder(message);
            log.info("Đã hoàn tồn kho thành công cho đơn hủy #{}", message.orderId());
        } catch (Exception ex) {
            log.error("Lỗi xử lý message hoàn kho đơn #{}: {}",
                    message != null ? message.orderId() : null, ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }
}
