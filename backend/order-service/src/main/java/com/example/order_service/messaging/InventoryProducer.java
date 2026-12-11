package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.OrderStockMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

/**
 * Producer chịu trách nhiệm gửi message JSON yêu cầu trừ hoặc hoàn tồn kho lên RabbitMQ.
 */
@Component
public class InventoryProducer {

    private static final Logger log = LoggerFactory.getLogger(InventoryProducer.class);

    private final RabbitTemplate rabbitTemplate;

    public InventoryProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void sendDeductStockMessage(OrderStockMessage message) {
        log.info("Gửi message xuất kho đơn #{} sang Exchange '{}' với routingKey '{}'",
                message.orderId(), RabbitMQConfig.ORDER_EXCHANGE, RabbitMQConfig.INVENTORY_ROUTING_KEY);

        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.INVENTORY_ROUTING_KEY,
                message
        );
    }

    public void sendRestoreStockMessage(OrderStockMessage message) {
        log.info("Gửi message hoàn kho do hủy đơn #{} sang Exchange '{}' với routingKey '{}'",
                message.orderId(), RabbitMQConfig.ORDER_EXCHANGE, RabbitMQConfig.INVENTORY_RESTORE_ROUTING_KEY);

        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.INVENTORY_RESTORE_ROUTING_KEY,
                message
        );
    }
}
