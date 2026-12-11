package com.example.payment_debt_service.scheduler;

import com.example.payment_debt_service.config.RabbitMQConfig;
import com.example.payment_debt_service.dto.EmailNotificationMessage;
import com.example.payment_debt_service.entity.CustomerDebt;
import com.example.payment_debt_service.entity.PaymentTransaction;
import com.example.payment_debt_service.entity.SupplierDebt;
import com.example.payment_debt_service.repository.CustomerDebtRepository;
import com.example.payment_debt_service.repository.PaymentTransactionRepository;
import com.example.payment_debt_service.repository.SupplierDebtRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

/**
 * Tác vụ định kỳ (@Scheduled) nhắc thanh toán công nợ sắp đến hạn / quá hạn và giao dịch QR chờ xác nhận.
 */
@Component
public class DebtScheduler {

    private static final Logger log = LoggerFactory.getLogger(DebtScheduler.class);

    private final CustomerDebtRepository customerDebtRepository;
    private final SupplierDebtRepository supplierDebtRepository;
    private final PaymentTransactionRepository txRepository;
    private final RabbitTemplate rabbitTemplate;

    public DebtScheduler(
            CustomerDebtRepository customerDebtRepository,
            SupplierDebtRepository supplierDebtRepository,
            PaymentTransactionRepository txRepository,
            RabbitTemplate rabbitTemplate) {
        this.customerDebtRepository = customerDebtRepository;
        this.supplierDebtRepository = supplierDebtRepository;
        this.txRepository = txRepository;
        this.rabbitTemplate = rabbitTemplate;
    }

    @Scheduled(initialDelay = 60_000, fixedRateString = "${app.scheduler.debt-reminder-ms:3600000}")
    public void remindUpcomingAndOverdueDebts() {
        LocalDate threshold = LocalDate.now().plusDays(3);

        List<CustomerDebt> dueCustomerDebts = customerDebtRepository.findAll().stream()
                .filter(d -> !"PAID".equals(d.getStatus()) && !"CANCELLED".equals(d.getStatus()))
                .filter(d -> d.getDueDate() != null && !d.getDueDate().isAfter(threshold))
                .toList();

        List<SupplierDebt> dueSupplierDebts = supplierDebtRepository.findAll().stream()
                .filter(d -> !"PAID".equals(d.getStatus()) && !"CANCELLED".equals(d.getStatus()))
                .filter(d -> d.getDueDate() != null && !d.getDueDate().isAfter(threshold))
                .toList();

        long pendingPayments = txRepository.findByStatusOrderByIdDesc("PENDING").size();

        if (dueCustomerDebts.isEmpty() && dueSupplierDebts.isEmpty() && pendingPayments == 0) {
            log.info("[Scheduler] Không có công nợ sắp đến hạn hoặc giao dịch chờ xác nhận.");
            return;
        }

        String summary = String.format(
                "Nhắc thanh toán định kỳ: %d công nợ khách hàng đến hạn/quá hạn, %d công nợ NCC cần trả, %d giao dịch CK/QR đang chờ xác nhận.",
                dueCustomerDebts.size(), dueSupplierDebts.size(), pendingPayments
        );
        log.warn("[Scheduler] {}", summary);

        try {
            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.EMAIL_QUEUE,
                    new EmailNotificationMessage(
                            "ketoan@mithoramart.vn",
                            "Kế toán MITHORA MART",
                            "Nhắc thanh toán hóa đơn & công nợ định kỳ",
                            summary
                    )
            );
        } catch (Exception ex) {
            log.warn("[Scheduler] Chưa gửi được thông báo nhắc công nợ sang RabbitMQ: {}", ex.getMessage());
        }
    }
}
