package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.CustomerPointsMessage;
import com.example.order_service.dto.OrderCancelPaymentMessage;
import com.example.order_service.dto.OrderCancelPointsMessage;
import com.example.order_service.dto.OrderCompletePaymentMessage;
import com.example.order_service.dto.OrderPaymentMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

/**
 * Producer gửi các sự kiện bất đồng bộ sang Customer Service (tích điểm) & Payment Service (thu tiền/công nợ/hủy đơn).
 */
@Component
public class OrderEventProducer {

    private static final Logger log = LoggerFactory.getLogger(OrderEventProducer.class);

    private final RabbitTemplate rabbitTemplate;

    public OrderEventProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void sendCustomerPoints(CustomerPointsMessage message) {
        log.info("Gửi sự kiện tích/đổi điểm cho đơn #{}", message.orderId());
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.CUSTOMER_POINTS_ROUTING_KEY,
                message
        );
    }

    public void sendOrderPayment(OrderPaymentMessage message) {
        log.info("Gửi sự kiện thanh toán/công nợ cho đơn #{}", message.orderId());
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.PAYMENT_ORDER_ROUTING_KEY,
                message
        );
    }

    public void sendOrderCancelPayment(OrderCancelPaymentMessage message) {
        log.info("Gửi sự kiện hủy công nợ/giao dịch chờ cho đơn #{}", message.orderId());
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.PAYMENT_ORDER_CANCEL_ROUTING_KEY,
                message
        );
    }

    public void sendOrderCancelPoints(OrderCancelPointsMessage message) {
        log.info("Gửi sự kiện hoàn/thu hồi điểm cho đơn hủy #{}", message.orderId());
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.CUSTOMER_POINTS_CANCEL_ROUTING_KEY,
                message
        );
    }

    public void sendOrderCompletePayment(OrderCompletePaymentMessage message) {
        log.info("Gửi sự kiện xác nhận thu tiền hoàn thành cho đơn #{}", message.orderId());
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.ORDER_EXCHANGE,
                RabbitMQConfig.PAYMENT_ORDER_COMPLETE_ROUTING_KEY,
                message
        );
    }
}
