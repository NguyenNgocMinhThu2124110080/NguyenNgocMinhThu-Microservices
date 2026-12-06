package com.example.order_service.messaging;

import com.example.order_service.config.RabbitMQConfig;
import com.example.order_service.dto.EmailMessage;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
public class EmailProducer {

    private final RabbitTemplate rabbitTemplate;

    public EmailProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void sendMessage(EmailMessage emailMessage) {
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.QUEUE_NAME,
                emailMessage
        );
        System.out.println("Producer - Đã gửi Message JSON: " + emailMessage);
    }
}
