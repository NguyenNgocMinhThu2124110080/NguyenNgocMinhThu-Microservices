package com.example.payment_debt_service.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Cấu hình RabbitMQ cho Payment & Debt Service:
 * - Nhận thanh toán/công nợ và hủy công nợ đơn bán hàng từ Order Service (order.exchange)
 * - Nhận phiếu chi/công nợ nhập hàng từ Inventory Service (inventory.exchange)
 * - Nhận phiếu chi trả lương từ Employee Service (employee.exchange)
 * - Khai báo email.queue cho tác vụ nhắc thanh toán công nợ định kỳ (@Scheduled)
 */
@Configuration
public class RabbitMQConfig {

    public static final String EMAIL_QUEUE = "email.queue";

    public static final String ORDER_EXCHANGE = "order.exchange";
    public static final String PAYMENT_ORDER_QUEUE = "payment.order.queue";
    public static final String PAYMENT_ORDER_ROUTING_KEY = "payment.order";

    public static final String PAYMENT_ORDER_CANCEL_QUEUE = "payment.order.cancel.queue";
    public static final String PAYMENT_ORDER_CANCEL_ROUTING_KEY = "payment.order.cancel";

    public static final String PAYMENT_ORDER_COMPLETE_QUEUE = "payment.order.complete.queue";
    public static final String PAYMENT_ORDER_COMPLETE_ROUTING_KEY = "payment.order.complete";

    public static final String INVENTORY_EXCHANGE = "inventory.exchange";
    public static final String PAYMENT_IMPORT_QUEUE = "payment.import.queue";
    public static final String PAYMENT_IMPORT_ROUTING_KEY = "payment.import";

    public static final String EMPLOYEE_EXCHANGE = "employee.exchange";
    public static final String PAYMENT_SALARY_QUEUE = "payment.salary.queue";
    public static final String PAYMENT_SALARY_ROUTING_KEY = "payment.salary";

    @Bean
    public Queue emailQueue() {
        return new Queue(EMAIL_QUEUE, true);
    }

    @Bean
    public DirectExchange orderExchange() {
        return new DirectExchange(ORDER_EXCHANGE, true, false);
    }

    @Bean
    public Queue paymentOrderQueue() {
        return new Queue(PAYMENT_ORDER_QUEUE, true);
    }

    @Bean
    public Binding paymentOrderBinding(Queue paymentOrderQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(paymentOrderQueue).to(orderExchange).with(PAYMENT_ORDER_ROUTING_KEY);
    }

    @Bean
    public Queue paymentOrderCancelQueue() {
        return new Queue(PAYMENT_ORDER_CANCEL_QUEUE, true);
    }

    @Bean
    public Binding paymentOrderCancelBinding(Queue paymentOrderCancelQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(paymentOrderCancelQueue).to(orderExchange).with(PAYMENT_ORDER_CANCEL_ROUTING_KEY);
    }

    @Bean
    public Queue paymentOrderCompleteQueue() {
        return new Queue(PAYMENT_ORDER_COMPLETE_QUEUE, true);
    }

    @Bean
    public Binding paymentOrderCompleteBinding(Queue paymentOrderCompleteQueue, DirectExchange orderExchange) {
        return BindingBuilder.bind(paymentOrderCompleteQueue).to(orderExchange).with(PAYMENT_ORDER_COMPLETE_ROUTING_KEY);
    }

    @Bean
    public DirectExchange inventoryExchange() {
        return new DirectExchange(INVENTORY_EXCHANGE, true, false);
    }

    @Bean
    public Queue paymentImportQueue() {
        return new Queue(PAYMENT_IMPORT_QUEUE, true);
    }

    @Bean
    public Binding paymentImportBinding(Queue paymentImportQueue, DirectExchange inventoryExchange) {
        return BindingBuilder.bind(paymentImportQueue).to(inventoryExchange).with(PAYMENT_IMPORT_ROUTING_KEY);
    }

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
