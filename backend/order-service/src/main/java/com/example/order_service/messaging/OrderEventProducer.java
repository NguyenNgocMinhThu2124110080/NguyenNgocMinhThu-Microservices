package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.CustomerPointsMessage;
import com.example.order_service.dto.OrderPaymentMessage;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

/**
 * Producer gửi các sự kiện bất đồng bộ sang Customer Service (tích điểm) & Payment Service (thu tiền/công nợ).
 */
@Component
public class OrderEventProducer {

    private final RabbitTemplate rabbitTemplate;

    public OrderEventProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void sendCustomerPoints(CustomerPointsMessage message) {
        System.out.println("[OrderEventProducer] Gửi sự kiện tích/đổi điểm cho đơn #" + message.orderId());
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.CUSTOMER_POINTS_ROUTING_KEY,
                message
        );
    }

    public void sendOrderPayment(OrderPaymentMessage message) {
        System.out.println("[OrderEventProducer] Gửi sự kiện thanh toán/công nợ cho đơn #" + message.orderId());
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.PAYMENT_ORDER_ROUTING_KEY,
                message
        );
    }
}
