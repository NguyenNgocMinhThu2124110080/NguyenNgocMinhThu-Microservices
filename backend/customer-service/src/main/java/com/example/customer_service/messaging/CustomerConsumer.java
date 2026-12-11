package com.example.customer_service.messaging;

import com.example.customer_service.config.RabbitMQConfig;
import com.example.customer_service.dto.CustomerPointsMessage;
import com.example.customer_service.service.CustomerService;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/**
 * Consumer lắng nghe queue customer.points.queue để tự động cộng/trừ điểm khách hàng khi đặt đơn.
 */
@Component
public class CustomerConsumer {

    private final CustomerService customerService;

    public CustomerConsumer(CustomerService customerService) {
        this.customerService = customerService;
    }

    @RabbitListener(queues = RabbitMQConfig.CUSTOMER_POINTS_QUEUE)
    public void handleOrderPoints(CustomerPointsMessage message) {
        System.out.println("[CustomerConsumer] Nhận xử lý điểm thưởng đơn hàng: " + message);
        try {
            customerService.processOrderPoints(message);
            System.out.println("[CustomerConsumer] Đã cập nhật điểm cho đơn #" + message.orderId());
        } catch (Exception ex) {
            System.err.println("[CustomerConsumer] Lỗi xử lý điểm thưởng: " + ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }
}
