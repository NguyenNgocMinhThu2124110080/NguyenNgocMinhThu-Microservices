package com.example.customer_service.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Cấu hình RabbitMQ bên Customer Service: nhận sự kiện tích/đổi điểm từ Order Service.
 */
@Configuration
public class RabbitMQConfig {

    public static final String ORDER_EXCHANGE = "order.exchange";
    public static final String CUSTOMER_POINTS_QUEUE = "customer.points.queue";
    public static final String CUSTOMER_POINTS_ROUTING_KEY = "customer.points";

    public static final String CUSTOMER_POINTS_CANCEL_QUEUE = "customer.points.cancel.queue";
    public static final String CUSTOMER_POINTS_CANCEL_ROUTING_KEY = "customer.points.cancel";

    @Bean
    public DirectExchange orderExchange() {
        return new DirectExchange(ORDER_EXCHANGE, true, false);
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
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter("*");
    }
}
