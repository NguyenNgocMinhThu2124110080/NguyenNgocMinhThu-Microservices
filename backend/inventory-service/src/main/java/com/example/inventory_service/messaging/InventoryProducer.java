package com.example.inventory_service.messaging;

import com.example.inventory_service.config.RabbitMQConfig;
import com.example.inventory_service.dto.ImportPaymentMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

/**
 * Producer gửi thông tin thanh toán / công nợ phiếu nhập hàng sang Payment & Debt Service qua RabbitMQ.
 */
@Component
public class InventoryProducer {

    private static final Logger log = LoggerFactory.getLogger(InventoryProducer.class);

    private final RabbitTemplate rabbitTemplate;

    public InventoryProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void sendImportPaymentMessage(ImportPaymentMessage message) {
        log.info("Gửi thông tin công nợ/thanh toán phiếu nhập #{} sang Exchange '{}'",
                message.receiptCode(), RabbitMQConfig.INVENTORY_EXCHANGE);
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.INVENTORY_EXCHANGE,
                RabbitMQConfig.PAYMENT_IMPORT_ROUTING_KEY,
                message
        );
    }
}
