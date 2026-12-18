package com.example.customer_service.service;

import com.example.customer_service.dto.*;
import com.example.customer_service.entity.Customer;
import com.example.customer_service.entity.PointRule;
import com.example.customer_service.entity.PointTransaction;
import com.example.customer_service.exception.ResourceNotFoundException;
import com.example.customer_service.repository.CustomerRepository;
import com.example.customer_service.repository.PointRuleRepository;
import com.example.customer_service.repository.PointTransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Nghiệp vụ quản lý Khách hàng, hạng thành viên và tích/đổi điểm thưởng.
 */
@Service
public class CustomerService {

    private static final Logger log = LoggerFactory.getLogger(CustomerService.class);

    private final CustomerRepository customerRepository;
    private final PointRuleRepository ruleRepository;
    private final PointTransactionRepository transactionRepository;

    public CustomerService(
            CustomerRepository customerRepository,
            PointRuleRepository ruleRepository,
            PointTransactionRepository transactionRepository) {
        this.customerRepository = customerRepository;
        this.ruleRepository = ruleRepository;
        this.transactionRepository = transactionRepository;
    }

    public List<CustomerResponse> getAll(String search) {
        List<Customer> list = (search != null && !search.isBlank())
                ? customerRepository.findByFullNameContainingIgnoreCaseOrPhoneContainingIgnoreCase(search.trim(), search.trim())
                : customerRepository.findAll();
        return list.stream().map(this::toResponse).toList();
    }

    public CustomerResponse getById(Long id) {
        return toResponse(findCustomerById(id));
    }

    public CustomerResponse getByPhone(String phone) {
        Customer customer = customerRepository.findByPhone(phone.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khách hàng SĐT: " + phone));
        return toResponse(customer);
    }

    @Transactional
    public CustomerResponse create(CustomerRequest request) {
        String phone = request.phone().trim();
        if (customerRepository.existsByPhone(phone)) {
            throw new IllegalArgumentException("Số điện thoại '" + phone + "' đã được đăng ký");
        }
        Customer c = new Customer();
        c.setFullName(request.fullName().trim());
        c.setPhone(phone);
        c.setEmail(request.email() != null && !request.email().isBlank() ? request.email().trim() : null);
        c.setAddress(request.address() != null ? request.address().trim() : null);
        c.setActive(request.active() != null ? request.active() : true);
        return toResponse(customerRepository.save(c));
    }

    @Transactional
    public CustomerResponse registerOrLogin(CustomerRequest request) {
        String phone = request.phone().trim();
        return customerRepository.findByPhone(phone)
                .map(this::toResponse)
                .orElseGet(() -> create(request));
    }

    @Transactional
    public CustomerResponse update(Long id, CustomerRequest request) {
        Customer existing = findCustomerById(id);
        String phone = request.phone().trim();
        if (!existing.getPhone().equals(phone) && customerRepository.existsByPhone(phone)) {
            throw new IllegalArgumentException("Số điện thoại '" + phone + "' đã thuộc về khách hàng khác");
        }
        existing.setFullName(request.fullName().trim());
        existing.setPhone(phone);
        existing.setEmail(request.email() != null && !request.email().isBlank() ? request.email().trim() : null);
        existing.setAddress(request.address() != null ? request.address().trim() : null);
        if (request.active() != null) {
            existing.setActive(request.active());
        }
        return toResponse(customerRepository.save(existing));
    }

    @Transactional
    public void delete(Long id) {
        if (!customerRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy khách hàng: " + id);
        }
        customerRepository.deleteById(id);
    }

    public PointRuleResponse getActiveRule() {
        return toRuleResponse(getOrCreateDefaultRule());
    }

    @Transactional
    public PointRuleResponse updateRule(PointRuleRequest request) {
        PointRule rule = getOrCreateDefaultRule();
        rule.setEarnUnitAmount(request.earnUnitAmount());
        rule.setEarnPointsPerUnit(request.earnPointsPerUnit());
        rule.setRedeemValuePerPoint(request.redeemValuePerPoint());
        rule.setMinRedeemPoints(request.minRedeemPoints());
        rule.setUpdatedAt(LocalDateTime.now());
        return toRuleResponse(ruleRepository.save(rule));
    }

    public List<PointTransactionResponse> getTransactions(Long customerId) {
        List<PointTransaction> list = customerId != null
                ? transactionRepository.findByCustomerIdOrderByIdDesc(customerId)
                : transactionRepository.findAllByOrderByIdDesc();
        return list.stream().map(this::toTxResponse).toList();
    }

    @Transactional
    public CustomerResponse adjustPoints(PointAdjustRequest request) {
        Customer customer = findCustomerById(request.customerId());
        int current = customer.getPoints() != null ? customer.getPoints() : 0;
        int next = current + request.pointsChange();
        if (next < 0) {
            throw new IllegalArgumentException("Số điểm sau điều chỉnh không được âm (hiện còn " + current + " điểm)");
        }
        customer.setPoints(next);
        Customer saved = customerRepository.save(customer);
        String note = request.note() != null && !request.note().isBlank()
                ? request.note().trim()
                : "Điều chỉnh điểm thủ công";
        recordTransaction(saved, null, "ADJUST", request.pointsChange(), note);
        return toResponse(saved);
    }

    /**
     * Order Service gọi đồng bộ qua RestClient để kiểm tra điểm khả dụng và tính tiền giảm giá.
     */
    public RedeemPreviewResponse previewRedeem(RedeemPreviewRequest request) {
        Customer customer = resolveCustomer(request.customerId(), request.phone());
        PointRule rule = getOrCreateDefaultRule();

        int current = customer.getPoints() != null ? customer.getPoints() : 0;
        int pts = request.pointsToUse();
        if (pts < rule.getMinRedeemPoints()) {
            throw new IllegalArgumentException("Cần đổi tối thiểu " + rule.getMinRedeemPoints() + " điểm");
        }
        if (current < pts) {
            throw new IllegalArgumentException(
                    "Khách hàng '" + customer.getFullName() + "' chỉ có " + current + " điểm, không đủ để đổi " + pts + " điểm"
            );
        }
        BigDecimal discount = rule.getRedeemValuePerPoint().multiply(BigDecimal.valueOf(pts));
        return new RedeemPreviewResponse(
                customer.getId(),
                customer.getFullName(),
                customer.getPhone(),
                current,
                pts,
                discount
        );
    }

    /**
     * Consumer RabbitMQ xử lý đổi điểm và cộng điểm thưởng sau khi tạo đơn thành công.
     */
    @Transactional
    public void processOrderPoints(CustomerPointsMessage message) {
        if (message == null || message.orderId() == null) {
            throw new IllegalArgumentException("Thiếu mã đơn hàng (orderId)");
        }
        if (message.customerId() == null && (message.customerPhone() == null || message.customerPhone().isBlank())) {
            throw new IllegalArgumentException("Thiếu thông tin khách hàng cho đơn #" + message.orderId());
        }
        if (message.usedPoints() != null && message.usedPoints() < 0) {
            throw new IllegalArgumentException("Số điểm đổi không được âm");
        }
        if (message.finalAmount() != null && message.finalAmount().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Giá trị đơn hàng không được âm");
        }

        // Tìm khách hàng; nếu chưa có hồ sơ thì tự tạo mới từ tên & SĐT trên đơn hàng
        Customer customer = findOrCreateCustomerForOrder(message);
        PointRule rule = getOrCreateDefaultRule();

        int usedPts = message.usedPoints() != null ? message.usedPoints() : 0;
        if (usedPts > 0 && !transactionRepository.existsByOrderIdAndCustomerIdAndType(
                message.orderId(), customer.getId(), "REDEEM")) {
            int current = customer.getPoints() != null ? customer.getPoints() : 0;
            if (current < usedPts) {
                throw new IllegalArgumentException("Không đủ điểm đổi cho đơn #" + message.orderId());
            }
            customer.setPoints(current - usedPts);
            customerRepository.save(customer);
            recordTransaction(customer, message.orderId(), "REDEEM", -usedPts,
                    "Đổi điểm giảm giá cho đơn hàng #" + message.orderId());
        }

        BigDecimal orderAmt = message.finalAmount() != null ? message.finalAmount() : BigDecimal.ZERO;
        if (!transactionRepository.existsByOrderIdAndCustomerIdAndType(
                message.orderId(), customer.getId(), "EARN")) {
            BigDecimal newTotalSpent = (customer.getTotalSpent() != null ? customer.getTotalSpent() : BigDecimal.ZERO)
                    .add(orderAmt);
            customer.setTotalSpent(newTotalSpent);
            customer.setTier(computeTier(newTotalSpent));

            int earnedPts = 0;
            if (rule.getEarnUnitAmount().compareTo(BigDecimal.ZERO) > 0 && orderAmt.compareTo(BigDecimal.ZERO) > 0) {
                int units = orderAmt.divide(rule.getEarnUnitAmount(), 0, RoundingMode.FLOOR).intValue();
                earnedPts = units * rule.getEarnPointsPerUnit();
            }

            if (earnedPts > 0) {
                int current = customer.getPoints() != null ? customer.getPoints() : 0;
                customer.setPoints(current + earnedPts);
                customer = customerRepository.save(customer);
                recordTransaction(customer, message.orderId(), "EARN", earnedPts,
                        "Tích điểm từ đơn hàng #" + message.orderId());
            } else {
                customerRepository.save(customer);
            }
        }
    }

    /**
     * Consumer RabbitMQ xử lý khi đơn hàng bị hủy:
     * hoàn lại điểm đã đổi (REDEEM), thu hồi điểm đã tích lũy (EARN), cập nhật lại chi tiêu & hạng thành viên.
     */
    @Transactional
    public void processOrderCancelPoints(OrderCancelPointsMessage msg) {
        if (msg == null || msg.orderId() == null) {
            throw new IllegalArgumentException("Thiếu orderId trong message hủy điểm đơn hàng");
        }
        Long orderId = msg.orderId();
        List<PointTransaction> orderTxs = transactionRepository.findByOrderId(orderId);

        Customer customer = null;
        if (msg.customerId() != null) {
            customer = customerRepository.findById(msg.customerId()).orElse(null);
        }
        if (customer == null && !orderTxs.isEmpty()) {
            customer = customerRepository.findById(orderTxs.get(0).getCustomerId()).orElse(null);
        }
        if (customer == null && msg.customerPhone() != null && !msg.customerPhone().isBlank()) {
            customer = customerRepository.findByPhone(msg.customerPhone().trim()).orElse(null);
        }
        if (customer == null) {
            log.info("Không tìm thấy hồ sơ thành viên cần hoàn/thu hồi điểm cho đơn hủy #{}", orderId);
            return;
        }

        if (transactionRepository.existsByOrderIdAndCustomerIdAndType(orderId, customer.getId(), "CANCEL_REFUND")
                || transactionRepository.existsByOrderIdAndCustomerIdAndType(orderId, customer.getId(), "CANCEL_REVOKE")
                || transactionRepository.existsByOrderIdAndCustomerIdAndType(orderId, customer.getId(), "CANCEL_ORDER")) {
            log.info("Bỏ qua đơn hủy #{} vì đã hoàn/thu hồi điểm trước đó", orderId);
            return;
        }

        int redeemedBack = orderTxs.stream()
                .filter(t -> "REDEEM".equals(t.getType()))
                .mapToInt(t -> Math.abs(t.getPointsChange()))
                .sum();
        int earnedRevoke = orderTxs.stream()
                .filter(t -> "EARN".equals(t.getType()))
                .mapToInt(t -> Math.max(0, t.getPointsChange()))
                .sum();

        BigDecimal orderAmt = msg.finalAmount() != null ? msg.finalAmount() : BigDecimal.ZERO;
        if (orderAmt.compareTo(BigDecimal.ZERO) > 0 && !orderTxs.isEmpty()) {
            BigDecimal currentSpent = customer.getTotalSpent() != null ? customer.getTotalSpent() : BigDecimal.ZERO;
            BigDecimal nextSpent = currentSpent.subtract(orderAmt).max(BigDecimal.ZERO);
            customer.setTotalSpent(nextSpent);
            customer.setTier(computeTier(nextSpent));
        } else if (orderAmt.compareTo(BigDecimal.ZERO) > 0 && customer.getTotalSpent() != null
                && customer.getTotalSpent().compareTo(orderAmt) >= 0) {
            BigDecimal nextSpent = customer.getTotalSpent().subtract(orderAmt);
            customer.setTotalSpent(nextSpent);
            customer.setTier(computeTier(nextSpent));
        }

        if (redeemedBack > 0) {
            int cur = customer.getPoints() != null ? customer.getPoints() : 0;
            customer.setPoints(cur + redeemedBack);
            customer = customerRepository.save(customer);
            recordTransaction(customer, orderId, "CANCEL_REFUND", redeemedBack,
                    "Hoàn điểm đã đổi do hủy đơn hàng #" + orderId);
        }

        if (earnedRevoke > 0) {
            int cur = customer.getPoints() != null ? customer.getPoints() : 0;
            int actualRevoke = Math.min(cur, earnedRevoke);
            customer.setPoints(cur - actualRevoke);
            customer = customerRepository.save(customer);
            recordTransaction(customer, orderId, "CANCEL_REVOKE", -actualRevoke,
                    "Thu hồi điểm tích lũy do hủy đơn hàng #" + orderId);
        }

        if (redeemedBack == 0 && earnedRevoke == 0) {
            customer = customerRepository.save(customer);
            recordTransaction(customer, orderId, "CANCEL_ORDER", 0,
                    "Cập nhật chi tiêu & hạng thành viên do hủy đơn hàng #" + orderId);
        }
        log.info("Đã hoàn/thu hồi điểm cho đơn hủy #{} (hoàn +{}, thu hồi -{})",
                orderId, redeemedBack, earnedRevoke);
    }

    private Customer findOrCreateCustomerForOrder(CustomerPointsMessage msg) {
        if (msg.customerId() != null) {
            return customerRepository.findById(msg.customerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khách hàng #" + msg.customerId()));
        }
        String phone = msg.customerPhone().trim();
        return customerRepository.findByPhone(phone).orElseGet(() -> {
            Customer c = new Customer();
            c.setFullName(msg.customerName() != null && !msg.customerName().isBlank()
                    ? msg.customerName().trim() : "Khách hàng " + phone);
            c.setPhone(phone);
            c.setPoints(0);
            c.setTotalSpent(BigDecimal.ZERO);
            c.setTier("STANDARD");
            return customerRepository.save(c);
        });
    }

    private Customer resolveCustomer(Long customerId, String phone) {
        if (customerId != null) {
            return findCustomerById(customerId);
        }
        if (phone != null && !phone.isBlank()) {
            return customerRepository.findByPhone(phone.trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khách hàng SĐT: " + phone));
        }
        throw new IllegalArgumentException("Cần cung cấp customerId hoặc số điện thoại khách hàng");
    }

    private Customer findCustomerById(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khách hàng: " + id));
    }

    private PointRule getOrCreateDefaultRule() {
        return ruleRepository.findAll().stream().findFirst().orElseGet(() -> ruleRepository.save(new PointRule()));
    }

    private String computeTier(BigDecimal totalSpent) {
        if (totalSpent.compareTo(BigDecimal.valueOf(5000000)) >= 0) return "GOLD";
        if (totalSpent.compareTo(BigDecimal.valueOf(1000000)) >= 0) return "SILVER";
        return "STANDARD";
    }

    private void recordTransaction(Customer c, Long orderId, String type, int change, String note) {
        PointTransaction tx = new PointTransaction();
        tx.setCustomerId(c.getId());
        tx.setCustomerName(c.getFullName());
        tx.setOrderId(orderId);
        tx.setType(type);
        tx.setPointsChange(change);
        tx.setBalanceAfter(c.getPoints());
        tx.setNote(note);
        tx.setCreatedAt(LocalDateTime.now());
        transactionRepository.save(tx);
    }

    private CustomerResponse toResponse(Customer c) {
        return new CustomerResponse(
                c.getId(), c.getFullName(), c.getPhone(), c.getEmail(),
                c.getAddress(), c.getPoints(), c.getTotalSpent(),
                c.getTier(), c.getActive(), c.getCreatedAt()
        );
    }

    private PointRuleResponse toRuleResponse(PointRule r) {
        return new PointRuleResponse(
                r.getId(), r.getEarnUnitAmount(), r.getEarnPointsPerUnit(),
                r.getRedeemValuePerPoint(), r.getMinRedeemPoints(), r.getUpdatedAt()
        );
    }

    private PointTransactionResponse toTxResponse(PointTransaction tx) {
        return new PointTransactionResponse(
                tx.getId(), tx.getCustomerId(), tx.getCustomerName(), tx.getOrderId(),
                tx.getType(), tx.getPointsChange(), tx.getBalanceAfter(),
                tx.getNote(), tx.getCreatedAt()
        );
    }
}
