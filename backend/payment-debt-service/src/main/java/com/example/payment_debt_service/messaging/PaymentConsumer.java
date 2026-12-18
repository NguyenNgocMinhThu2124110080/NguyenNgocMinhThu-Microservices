package com.example.payment_debt_service.messaging;

import com.example.payment_debt_service.config.RabbitMQConfig;
import com.example.payment_debt_service.dto.ImportPaymentMessage;
import com.example.payment_debt_service.dto.OrderCancelPaymentMessage;
import com.example.payment_debt_service.dto.OrderCompletePaymentMessage;
import com.example.payment_debt_service.dto.OrderPaymentMessage;
import com.example.payment_debt_service.dto.SalaryPaymentMessage;
import com.example.payment_debt_service.service.PaymentDebtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/**
 * Consumer lắng nghe các hàng đợi thanh toán & công nợ từ Order, Inventory và Employee Service.
 */
@Component
public class PaymentConsumer {

    private static final Logger log = LoggerFactory.getLogger(PaymentConsumer.class);

    private final PaymentDebtService paymentDebtService;

    public PaymentConsumer(PaymentDebtService paymentDebtService) {
        this.paymentDebtService = paymentDebtService;
    }

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_ORDER_QUEUE)
    public void receiveOrderPayment(OrderPaymentMessage message) {
        log.info("Nhận sự kiện thanh toán/công nợ đơn #{}", message != null ? message.orderId() : null);
        try {
            paymentDebtService.processOrderPayment(message);
        } catch (Exception ex) {
            log.error("Lỗi xử lý thanh toán đơn #{}: {}",
                    message != null ? message.orderId() : null, ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_ORDER_CANCEL_QUEUE)
    public void receiveOrderCancelPayment(OrderCancelPaymentMessage message) {
        log.info("Nhận sự kiện hủy công nợ/giao dịch chờ cho đơn #{}", message != null ? message.orderId() : null);
        try {
            paymentDebtService.cancelOrderPaymentAndDebt(message);
        } catch (Exception ex) {
            log.error("Lỗi xử lý hủy công nợ đơn #{}: {}",
                    message != null ? message.orderId() : null, ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_ORDER_COMPLETE_QUEUE)
    public void receiveOrderCompletePayment(OrderCompletePaymentMessage message) {
        log.info("Nhận sự kiện hoàn thành thu tiền COD đơn #{}", message != null ? message.orderId() : null);
        try {
            paymentDebtService.completeOrderPayment(message);
        } catch (Exception ex) {
            log.error("Lỗi xác nhận thu tiền COD đơn #{}: {}",
                    message != null ? message.orderId() : null, ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_IMPORT_QUEUE)
    public void receiveImportPayment(ImportPaymentMessage message) {
        log.info("Nhận sự kiện thanh toán/công nợ phiếu nhập #{}", message != null ? message.receiptCode() : null);
        try {
            paymentDebtService.processImportPayment(message);
        } catch (Exception ex) {
            log.error("Lỗi xử lý thanh toán phiếu nhập #{}: {}",
                    message != null ? message.receiptCode() : null, ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_SALARY_QUEUE)
    public void receiveSalaryPayment(SalaryPaymentMessage message) {
        log.info("Nhận sự kiện chi trả bảng lương #{}", message != null ? message.payrollId() : null);
        try {
            paymentDebtService.processSalaryPayment(message);
        } catch (Exception ex) {
            log.error("Lỗi xử lý chi lương #{}: {}",
                    message != null ? message.payrollId() : null, ex.getMessage());
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }
}
