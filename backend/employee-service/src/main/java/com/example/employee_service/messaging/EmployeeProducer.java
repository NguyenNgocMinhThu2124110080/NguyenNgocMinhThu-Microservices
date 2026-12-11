package com.example.employee_service.messaging;

import com.example.employee_service.config.RabbitMQConfig;
import com.example.employee_service.dto.SalaryPaymentMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

/**
 * Producer gửi yêu cầu ghi nhận chi trả bảng lương sang Payment & Debt Service qua RabbitMQ.
 */
@Component
public class EmployeeProducer {

    private static final Logger log = LoggerFactory.getLogger(EmployeeProducer.class);

    private final RabbitTemplate rabbitTemplate;

    public EmployeeProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void sendSalaryPayment(SalaryPaymentMessage message) {
        log.info("Gửi phiếu chi lương #{} ({}) sang RabbitMQ", message.payrollId(), message.employeeName());
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.EMPLOYEE_EXCHANGE,
                RabbitMQConfig.PAYMENT_SALARY_ROUTING_KEY,
                message
        );
    }
}
