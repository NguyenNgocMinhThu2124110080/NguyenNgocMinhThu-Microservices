package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.OrderStockMessage;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

/**
 * Producer chịu trách nhiệm gửi message JSON yêu cầu trừ tồn kho lên RabbitMQ
 * ngay sau khi đơn hàng được lưu thành công trong Order Service.
 */
@Component
public class InventoryProducer {

    private final RabbitTemplate rabbitTemplate;

    public InventoryProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    /**
     * Đẩy OrderStockMessage vào DirectExchange "order.exchange"
     * với routingKey "inventory.deduct" -> RabbitMQ định tuyến tới "inventory.queue".
     */
    public void sendDeductStockMessage(OrderStockMessage message) {
        System.out.println("====================================================");
        System.out.println("[InventoryProducer] Gửi message xuất kho sang Exchange '"
                + RabbitMQConfig.ORDER_EXCHANGE + "' với routingKey '"
                + RabbitMQConfig.INVENTORY_ROUTING_KEY + "': " + message);

        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.INVENTORY_ROUTING_KEY,
                message
        );
    }
}
