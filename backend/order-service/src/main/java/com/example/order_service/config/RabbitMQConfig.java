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
 * Bao gồm hàng đợi email.queue và luồng Exchange -> Queue cho Inventory, Customer & Payment.
 */
@Configuration
public class RabbitMQConfig {

    public static final String QUEUE_NAME = "email.queue";

    public static final String ORDER_EXCHANGE = "order.exchange";
    public static final String INVENTORY_QUEUE = "inventory.queue";
    public static final String INVENTORY_ROUTING_KEY = "inventory.deduct";

    public static final String INVENTORY_RESTORE_QUEUE = "inventory.restore.queue";
    public static final String INVENTORY_RESTORE_ROUTING_KEY = "inventory.restore";

    public static final String CUSTOMER_POINTS_QUEUE = "customer.points.queue";
    public static final String CUSTOMER_POINTS_ROUTING_KEY = "customer.points";
    public static final String CUSTOMER_POINTS_CANCEL_QUEUE = "customer.points.cancel.queue";
    public static final String CUSTOMER_POINTS_CANCEL_ROUTING_KEY = "customer.points.cancel";

    public static final String PAYMENT_ORDER_QUEUE = "payment.order.queue";
    public static final String PAYMENT_ORDER_ROUTING_KEY = "payment.order";

    public static final String PAYMENT_ORDER_CANCEL_QUEUE = "payment.order.cancel.queue";
    public static final String PAYMENT_ORDER_CANCEL_ROUTING_KEY = "payment.order.cancel";

    public static final String PAYMENT_ORDER_COMPLETE_QUEUE = "payment.order.complete.queue";
    public static final String PAYMENT_ORDER_COMPLETE_ROUTING_KEY = "payment.order.complete";

    @Bean
    public Queue emailQueue() {
        return new Queue(QUEUE_NAME, true);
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

    @Bean
    public Queue paymentOrderCancelQueue() {
        return new Queue(PAYMENT_ORDER_CANCEL_QUEUE, true);
    }

    @Bean
    public Binding paymentOrderCancelBinding(Queue paymentOrderCancelQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(paymentOrderCancelQueue)
                .to(orderExchange)
                .with(PAYMENT_ORDER_CANCEL_ROUTING_KEY);
    }

    @Bean
    public Queue customerPointsCancelQueue() {
        return new Queue(CUSTOMER_POINTS_CANCEL_QUEUE, true);
    }

    @Bean
    public Binding customerPointsCancelBinding(Queue customerPointsCancelQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(customerPointsCancelQueue)
                .to(orderExchange)
                .with(CUSTOMER_POINTS_CANCEL_ROUTING_KEY);
    }

    @Bean
    public Queue paymentOrderCompleteQueue() {
        return new Queue(PAYMENT_ORDER_COMPLETE_QUEUE, true);
    }

    @Bean
    public Binding paymentOrderCompleteBinding(Queue paymentOrderCompleteQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(paymentOrderCompleteQueue)
                .to(orderExchange)
                .with(PAYMENT_ORDER_COMPLETE_ROUTING_KEY);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter("*");
    }
}
