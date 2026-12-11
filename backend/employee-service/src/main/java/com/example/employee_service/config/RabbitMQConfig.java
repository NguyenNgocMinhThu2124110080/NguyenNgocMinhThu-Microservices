package com.example.employee_service.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Cấu hình RabbitMQ bên Employee Service để đẩy phiếu chi trả lương sang Payment Service.
 */
@Configuration
public class RabbitMQConfig {

    public static final String EMPLOYEE_EXCHANGE = "employee.exchange";
    public static final String PAYMENT_SALARY_QUEUE = "payment.salary.queue";
    public static final String PAYMENT_SALARY_ROUTING_KEY = "payment.salary";

    @Bean
    public DirectExchange employeeExchange() {
        return new DirectExchange(EMPLOYEE_EXCHANGE, true, false);
    }

    @Bean
    public Queue paymentSalaryQueue() {
        return new Queue(PAYMENT_SALARY_QUEUE, true);
    }

    @Bean
    public Binding paymentSalaryBinding(Queue paymentSalaryQueue, DirectExchange employeeExchange) {
        return BindingBuilder.bind(paymentSalaryQueue).to(employeeExchange).with(PAYMENT_SALARY_ROUTING_KEY);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter("*");
    }
}
