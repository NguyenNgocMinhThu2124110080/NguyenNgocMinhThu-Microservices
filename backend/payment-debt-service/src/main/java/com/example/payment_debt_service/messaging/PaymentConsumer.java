package com.example.payment_debt_service.messaging;

import com.example.payment_debt_service.config.RabbitMQConfig;
import com.example.payment_debt_service.dto.ImportPaymentMessage;
import com.example.payment_debt_service.dto.OrderPaymentMessage;
import com.example.payment_debt_service.dto.SalaryPaymentMessage;
import com.example.payment_debt_service.service.PaymentDebtService;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/**
 * Consumer lắng nghe các hàng đợi thanh toán & công nợ từ Order, Inventory và Employee Service.
 */
@Component
public class PaymentConsumer {

    private final PaymentDebtService paymentDebtService;

    public PaymentConsumer(PaymentDebtService paymentDebtService) {
        this.paymentDebtService = paymentDebtService;
    }

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_ORDER_QUEUE)
    public void receiveOrderPayment(OrderPaymentMessage message) {
        System.out.println("[PaymentConsumer] Nhận thanh toán/công nợ đơn hàng: " + message);
        try {
            paymentDebtService.processOrderPayment(message);
        } catch (Exception ex) {
            System.err.println("[PaymentConsumer] Lỗi xử lý đơn hàng: " + ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_IMPORT_QUEUE)
    public void receiveImportPayment(ImportPaymentMessage message) {
        System.out.println("[PaymentConsumer] Nhận thanh toán/công nợ phiếu nhập: " + message);
        try {
            paymentDebtService.processImportPayment(message);
        } catch (Exception ex) {
            System.err.println("[PaymentConsumer] Lỗi xử lý phiếu nhập: " + ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_SALARY_QUEUE)
    public void receiveSalaryPayment(SalaryPaymentMessage message) {
        System.out.println("[PaymentConsumer] Nhận chi trả bảng lương: " + message);
        try {
            paymentDebtService.processSalaryPayment(message);
        } catch (Exception ex) {
            System.err.println("[PaymentConsumer] Lỗi xử lý chi lương: " + ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }
}
