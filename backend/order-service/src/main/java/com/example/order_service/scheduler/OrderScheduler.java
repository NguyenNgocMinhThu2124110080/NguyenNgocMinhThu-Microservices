package com.example.order_service.scheduler;

import com.example.order_service.dto.EmailMessage;
import com.example.order_service.entity.Order;
import com.example.order_service.messaging.EmailProducer;
import com.example.order_service.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

/**
 * Tác vụ định kỳ (@Scheduled) cho Order Service:
 * - Tổng hợp đơn hàng chưa hoàn thành mỗi 3 giờ
 * - Tổng hợp doanh thu cuối ngày lúc 23:55 và đẩy thông báo qua RabbitMQ
 */
@Component
public class OrderScheduler {

    private static final Logger log = LoggerFactory.getLogger(OrderScheduler.class);
    private static final Set<String> OPEN_STATUSES = Set.of("PENDING", "CONFIRMED", "SHIPPING");

    private final OrderRepository orderRepository;
    private final EmailProducer emailProducer;

    public OrderScheduler(OrderRepository orderRepository, EmailProducer emailProducer) {
        this.orderRepository = orderRepository;
        this.emailProducer = emailProducer;
    }

    @Scheduled(cron = "${app.scheduler.pending-orders-cron:0 0 */3 * * *}")
    public void summarizePendingOrders() {
        List<Order> openOrders = orderRepository.findAll().stream()
                .filter(o -> o.getStatus() != null && OPEN_STATUSES.contains(o.getStatus().toUpperCase()))
                .toList();

        if (openOrders.isEmpty()) {
            log.info("[Scheduler] Hiện không có đơn hàng tồn đọng cần xử lý.");
            return;
        }

        String content = String.format(
                "Hệ thống có %d đơn hàng đang chờ/đang giao cần theo dõi (PENDING/CONFIRMED/SHIPPING).",
                openOrders.size()
        );
        log.info("[Scheduler] {}", content);
        sendSafeNotification("Tổng hợp đơn hàng chưa xử lý", content);
    }

    @Scheduled(cron = "${app.scheduler.daily-revenue-cron:0 55 23 * * *}")
    public void summarizeDailyRevenue() {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        List<Order> completedToday = orderRepository.findAll().stream()
                .filter(o -> "COMPLETED".equalsIgnoreCase(o.getStatus()))
                .filter(o -> o.getOrderDate() != null && !o.getOrderDate().isBefore(startOfDay))
                .toList();

        BigDecimal totalRevenue = completedToday.stream()
                .map(o -> o.getFinalAmount() != null ? o.getFinalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        String content = String.format(
                "Báo cáo cuối ngày %s: %d đơn hoàn thành, tổng doanh thu %,.0f VND.",
                LocalDate.now(), completedToday.size(), totalRevenue
        );
        log.info("[Scheduler] {}", content);
        sendSafeNotification("Tổng hợp doanh thu cuối ngày MITHORA MART", content);
    }

    private void sendSafeNotification(String subject, String content) {
        try {
            emailProducer.sendMessage(new EmailMessage(
                    "quanly@mithoramart.vn",
                    "Quản lý MITHORA MART",
                    subject,
                    content
            ));
        } catch (Exception ex) {
            log.warn("[Scheduler] Chưa gửi được thông báo sang RabbitMQ: {}", ex.getMessage());
        }
    }
}
