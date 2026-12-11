package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.EmailMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
public class EmailProducer {

    private static final Logger log = LoggerFactory.getLogger(EmailProducer.class);

    private final RabbitTemplate rabbitTemplate;

    public EmailProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void sendMessage(EmailMessage emailMessage) {
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.QUEUE_NAME,
                emailMessage
        );
        log.info("Đã gửi thông báo email tới {} | Tiêu đề: {}", emailMessage.to(), emailMessage.subject());
    }
}
