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
 * Cấu hình RabbitMQ bên phía Consumer (Inventory Service).
 * Khai báo Exchange, Queue và Binding khớp 100% với Order Service (Producer)
 * để dịch vụ nào khởi động trước cũng tự tạo được hạ tầng hàng đợi trên RabbitMQ.
 */
@Configuration
public class RabbitMQConfig {

    // Tên Exchange, Queue và Routing Key dùng chung giữa Order Service và Inventory Service
    public static final String ORDER_EXCHANGE = "order.exchange";
    public static final String INVENTORY_QUEUE = "inventory.queue";
    public static final String INVENTORY_ROUTING_KEY = "inventory.deduct";

    // Kênh RabbitMQ từ Inventory Service -> Payment & Debt Service (phiếu nhập hàng & công nợ NCC)
    public static final String INVENTORY_EXCHANGE = "inventory.exchange";
    public static final String PAYMENT_IMPORT_QUEUE = "payment.import.queue";
    public static final String PAYMENT_IMPORT_ROUTING_KEY = "payment.import";

    /**
     * DirectExchange: chuyển tiếp message tới đúng Queue khớp chính xác Routing Key.
     * durable = true: giữ lại Exchange khi RabbitMQ khởi động lại.
     */
    @Bean
    public DirectExchange orderExchange() {
        return new DirectExchange(ORDER_EXCHANGE, true, false);
    }

    /**
     * Queue lưu các yêu cầu trừ tồn kho do Order Service gửi sang.
     * durable = true: message được lưu xuống đĩa, không bị mất nếu RabbitMQ tắt đột ngột.
     */
    @Bean
    public Queue inventoryQueue() {
        return new Queue(INVENTORY_QUEUE, true);
    }

    /**
     * Binding: gắn kết inventory.queue vào order.exchange thông qua routing key "inventory.deduct".
     */
    @Bean
    public Binding inventoryBinding(Queue inventoryQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(inventoryQueue)
                .to(orderExchange)
                .with(INVENTORY_ROUTING_KEY);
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

    /**
     * Bộ chuyển đổi JSON cho RabbitMQ.
     * "*" cho phép nhận message JSON được serialize từ DTO ở package khác (order_service).
     */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter("*");
    }
}
