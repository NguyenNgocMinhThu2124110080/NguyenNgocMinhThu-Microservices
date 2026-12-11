package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.EmailMessage;
import com.example.order_service.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class EmailConsumer {

    private static final Logger log = LoggerFactory.getLogger(EmailConsumer.class);

    private final EmailService emailService;

    public EmailConsumer(EmailService emailService) {
        this.emailService = emailService;
    }

    @RabbitListener(queues = RabbitMQConfig.QUEUE_NAME)
    public void receiveMessage(EmailMessage emailMessage) {
        log.info("[Thread: {}] Nhận yêu cầu gửi thông báo tới: {}",
                Thread.currentThread().getName(), emailMessage != null ? emailMessage.to() : null);
        emailService.sendEmail(emailMessage);
    }
}
