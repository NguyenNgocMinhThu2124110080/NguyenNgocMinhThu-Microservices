package com.example.order_service.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Cấu hình RabbitMQ bên phía Order Service (Producer).
 * Bao gồm hàng đợi Câu C (email.queue) và luồng Exchange -> Queue cho Câu D (trừ tồn kho).
 */
@Configuration
public class RabbitMQConfig {

    // Queue dùng cho bài demo Câu C
    public static final String QUEUE_NAME = "email.queue";

    // Hằng số Exchange, Queue và Routing Key dùng cho Câu D (Order -> Inventory)
    public static final String ORDER_EXCHANGE = "order.exchange";
    public static final String INVENTORY_QUEUE = "inventory.queue";
    public static final String INVENTORY_ROUTING_KEY = "inventory.deduct";

    // Kênh RabbitMQ dùng cho Câu E (Order -> Customer Points & Payment/Debt)
    public static final String CUSTOMER_POINTS_QUEUE = "customer.points.queue";
    public static final String CUSTOMER_POINTS_ROUTING_KEY = "customer.points";
    public static final String PAYMENT_ORDER_QUEUE = "payment.order.queue";
    public static final String PAYMENT_ORDER_ROUTING_KEY = "payment.order";

    @Bean
    public Queue emailQueue() {
        return new Queue(QUEUE_NAME, true);
    }

    /**
     * DirectExchange nhận message từ Order Service rồi định tuyến theo Routing Key.
     */
    @Bean
    public DirectExchange orderExchange() {
        return new DirectExchange(ORDER_EXCHANGE, true, false);
    }

    /**
     * Hàng đợi chứa các yêu cầu trừ tồn kho (durable = true: giữ message khi RabbitMQ restart).
     */
    @Bean
    public Queue inventoryQueue() {
        return new Queue(INVENTORY_QUEUE, true);
    }

    /**
     * Gắn kết inventory.queue với order.exchange thông qua routing key "inventory.deduct".
     */
    @Bean
    public Binding inventoryBinding(Queue inventoryQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(inventoryQueue)
                .to(orderExchange)
                .with(INVENTORY_ROUTING_KEY);
    }

    @Bean
    public Queue customerPointsQueue() {
        return new Queue(CUSTOMER_POINTS_QUEUE, true);
    }

    @Bean
    public Binding customerPointsBinding(Queue customerPointsQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(customerPointsQueue)
                .to(orderExchange)
                .with(CUSTOMER_POINTS_ROUTING_KEY);
    }

    @Bean
    public Queue paymentOrderQueue() {
        return new Queue(PAYMENT_ORDER_QUEUE, true);
    }

    @Bean
    public Binding paymentOrderBinding(Queue paymentOrderQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(paymentOrderQueue)
                .to(orderExchange)
                .with(PAYMENT_ORDER_ROUTING_KEY);
    }

    /**
     * Chuyển object Java thành JSON khi gửi qua RabbitMQ và đọc lại thành JSON object ở Consumer.
     */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter("*");
    }
}
