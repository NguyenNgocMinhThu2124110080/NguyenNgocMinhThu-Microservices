package com.example.inventory_service.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Cấu hình RabbitMQ bên Inventory Service (Consumer & Producer):
 * - Nhận trừ tồn kho (inventory.deduct) và hoàn tồn kho khi hủy đơn (inventory.restore) từ order.exchange
 * - Gửi sự kiện thanh toán phiếu nhập hàng sang Payment & Debt Service (inventory.exchange)
 * - Khai báo email.queue cho cảnh báo tồn kho định kỳ (@Scheduled)
 */
@Configuration
public class RabbitMQConfig {

    public static final String EMAIL_QUEUE = "email.queue";

    public static final String ORDER_EXCHANGE = "order.exchange";
    public static final String INVENTORY_QUEUE = "inventory.queue";
    public static final String INVENTORY_ROUTING_KEY = "inventory.deduct";

    public static final String INVENTORY_RESTORE_QUEUE = "inventory.restore.queue";
    public static final String INVENTORY_RESTORE_ROUTING_KEY = "inventory.restore";

    public static final String INVENTORY_EXCHANGE = "inventory.exchange";
    public static final String PAYMENT_IMPORT_QUEUE = "payment.import.queue";
    public static final String PAYMENT_IMPORT_ROUTING_KEY = "payment.import";

    @Bean
    public Queue emailQueue() {
        return new Queue(EMAIL_QUEUE, true);
    }

    @Bean
    public DirectExchange orderExchange() {
        return new DirectExchange(ORDER_EXCHANGE, true, false);
    }

    @Bean
    public Queue inventoryQueue() {
        return new Queue(INVENTORY_QUEUE, true);
    }

    @Bean
    public Binding inventoryBinding(Queue inventoryQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(inventoryQueue)
                .to(orderExchange)
                .with(INVENTORY_ROUTING_KEY);
    }

    @Bean
    public Queue inventoryRestoreQueue() {
        return new Queue(INVENTORY_RESTORE_QUEUE, true);
    }

    @Bean
    public Binding inventoryRestoreBinding(Queue inventoryRestoreQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(inventoryRestoreQueue)
                .to(orderExchange)
                .with(INVENTORY_RESTORE_ROUTING_KEY);
    }

    @Bean
    public DirectExchange inventoryExchange() {
        return new DirectExchange(INVENTORY_EXCHANGE, true, false);
    }

    @Bean
    public Queue paymentImportQueue() {
        return new Queue(PAYMENT_IMPORT_QUEUE, true);
    }

    @Bean
    public Binding paymentImportBinding(Queue paymentImportQueue, DirectExchange inventoryExchange) {
        return BindingBuilder.bind(paymentImportQueue)
                .to(inventoryExchange)
                .with(PAYMENT_IMPORT_ROUTING_KEY);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter("*");
    }
}
