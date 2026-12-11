package com.example.employee_service.messaging;

import com.example.employee_service.config.RabbitMQConfig;
import com.example.employee_service.dto.SalaryPaymentMessage;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

/**
 * Producer gửi yêu cầu ghi nhận chi trả bảng lương sang Payment & Debt Service qua RabbitMQ.
 */
@Component
public class EmployeeProducer {

    private final RabbitTemplate rabbitTemplate;

    public EmployeeProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void sendSalaryPayment(SalaryPaymentMessage message) {
        System.out.println("[EmployeeProducer] Gửi phiếu chi lương #" + message.payrollId()
                + " (" + message.employeeName() + ") sang RabbitMQ");
        rabbitTemplate.convertAndSend(
                RabbitMQConfig.EMPLOYEE_EXCHANGE,
                RabbitMQConfig.PAYMENT_SALARY_ROUTING_KEY,
                message
        );
    }
}
