package com.example.customer_service.messaging;

import com.example.customer_service.config.RabbitMQConfig;
import com.example.customer_service.dto.CustomerPointsMessage;
import com.example.customer_service.dto.OrderCancelPointsMessage;
import com.example.customer_service.service.CustomerService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/**
 * Consumer lắng nghe queue customer.points.queue để tự động cộng/trừ điểm khách hàng khi đặt đơn.
 */
@Component
public class CustomerConsumer {

    private static final Logger log = LoggerFactory.getLogger(CustomerConsumer.class);

    private final CustomerService customerService;

    public CustomerConsumer(CustomerService customerService) {
        this.customerService = customerService;
    }

    @RabbitListener(queues = RabbitMQConfig.CUSTOMER_POINTS_QUEUE)
    public void handleOrderPoints(CustomerPointsMessage message) {
        log.info("Nhận xử lý điểm thưởng cho đơn #{}", message != null ? message.orderId() : null);
        try {
            customerService.processOrderPoints(message);
            log.info("Đã cập nhật điểm cho đơn #{}", message.orderId());
        } catch (Exception ex) {
            log.error("Lỗi xử lý điểm thưởng đơn #{}: {}", message != null ? message.orderId() : null, ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }

    /**
     * Khi đơn hàng bị hủy: hoàn lại điểm đã đổi và thu hồi điểm đã cộng của đơn đó.
     */
    @RabbitListener(queues = RabbitMQConfig.CUSTOMER_POINTS_CANCEL_QUEUE)
    public void handleOrderCancelPoints(OrderCancelPointsMessage message) {
        log.info("Nhận sự kiện hoàn/thu hồi điểm cho đơn hủy #{}", message != null ? message.orderId() : null);
        try {
            customerService.processOrderCancelPoints(message);
        } catch (Exception ex) {
            log.error("Lỗi hoàn/thu hồi điểm đơn hủy #{}: {}", message != null ? message.orderId() : null, ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }
}
