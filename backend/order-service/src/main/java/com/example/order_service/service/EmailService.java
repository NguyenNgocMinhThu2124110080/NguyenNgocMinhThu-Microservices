package com.example.order_service.service;

import com.example.order_service.dto.EmailMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Service xử lý thông báo xác nhận / hủy đơn hàng nhận từ RabbitMQ.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    public void sendEmail(EmailMessage emailMessage) {
        log.info("Gửi thông báo tới: {} | Khách hàng: {} | Tiêu đề: {} | Nội dung: {}",
                emailMessage.to(), emailMessage.customerName(), emailMessage.subject(), emailMessage.content());
    }
}
