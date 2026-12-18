package com.example.payment_debt_service.service;

import com.example.payment_debt_service.dto.*;
import com.example.payment_debt_service.entity.CustomerDebt;
import com.example.payment_debt_service.entity.PaymentTransaction;
import com.example.payment_debt_service.entity.SupplierDebt;
import com.example.payment_debt_service.exception.ResourceNotFoundException;
import com.example.payment_debt_service.repository.CustomerDebtRepository;
import com.example.payment_debt_service.repository.PaymentTransactionRepository;
import com.example.payment_debt_service.repository.SupplierDebtRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Nghiệp vụ Thanh toán (Tiền mặt, Chuyển khoản, QR, Hoàn tiền) & Công nợ Phải thu KH / Phải trả NCC.
 */
@Service
public class PaymentDebtService {

    private static final Logger log = LoggerFactory.getLogger(PaymentDebtService.class);
    private static final DateTimeFormatter CODE_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final AtomicInteger SEQ = new AtomicInteger(100);

    private final PaymentTransactionRepository txRepository;
    private final CustomerDebtRepository customerDebtRepository;
    private final SupplierDebtRepository supplierDebtRepository;

    public PaymentDebtService(
            PaymentTransactionRepository txRepository,
            CustomerDebtRepository customerDebtRepository,
            SupplierDebtRepository supplierDebtRepository) {
        this.txRepository = txRepository;
        this.customerDebtRepository = customerDebtRepository;
        this.supplierDebtRepository = supplierDebtRepository;
    }

    public List<PaymentResponse> getAllPayments(String category, String status) {
        return getAllPayments(category, status, null);
    }

    public List<PaymentResponse> getAllPayments(String category, String status, String search) {
        String cat = (category != null && !category.isBlank()) ? category.trim() : null;
        String st = (status != null && !status.isBlank()) ? status.trim() : null;
        String kw = (search != null && !search.isBlank()) ? search.trim() : null;
        return txRepository.findFiltered(cat, st, kw, Sort.by(Sort.Direction.DESC, "id"))
                .stream().map(this::toPaymentResponse).toList();
    }

    public Page<PaymentResponse> getPaymentsPage(String category, String status, String search, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String cat = (category != null && !category.isBlank()) ? category.trim() : null;
        String st = (status != null && !status.isBlank()) ? status.trim() : null;
        String kw = (search != null && !search.isBlank()) ? search.trim() : null;
        return txRepository.findFilteredPage(
                cat, st, kw, PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "id"))
        ).map(this::toPaymentResponse);
    }

    public PaymentResponse getPaymentById(Long id) {
        PaymentTransaction tx = txRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch: " + id));
        return toPaymentResponse(tx);
    }

    @Transactional
    public PaymentResponse createManualPayment(PaymentRequest request) {
        String method = request.method().trim().toUpperCase();
        String status = ("QR".equals(method) || "BANK_TRANSFER".equals(method)) ? "PENDING" : "CONFIRMED";
        String qr = ("QR".equals(method) || "BANK_TRANSFER".equals(method))
                ? buildQrUrl(request.amount(), "MITHORA-" + request.category())
                : null;
        PaymentTransaction tx = saveTransaction(
                request.direction().trim().toUpperCase(),
                request.category().trim().toUpperCase(),
                method,
                status,
                request.amount(),
                request.referenceId(),
                request.partnerName(),
                request.partnerPhone(),
                qr,
                request.note()
        );
        return toPaymentResponse(tx);
    }

    @Transactional
    public PaymentResponse confirmPayment(Long id) {
        PaymentTransaction tx = txRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch: " + id));
        if ("REFUNDED".equals(tx.getStatus())) {
            throw new IllegalArgumentException("Giao dịch này đã hoàn tiền, không thể xác nhận");
        }
        tx.setStatus("CONFIRMED");
        return toPaymentResponse(txRepository.save(tx));
    }

    @Transactional
    public PaymentResponse refundPayment(Long id) {
        PaymentTransaction tx = txRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch: " + id));
        if (!"CONFIRMED".equals(tx.getStatus())) {
            throw new IllegalArgumentException("Chỉ có thể hoàn tiền cho giao dịch đã xác nhận thanh toán (CONFIRMED)");
        }
        tx.setStatus("REFUNDED");
        txRepository.save(tx);

        PaymentTransaction refundTx = saveTransaction(
                "OUT",
                "REFUND",
                tx.getMethod(),
                "CONFIRMED",
                tx.getAmount(),
                tx.getReferenceId(),
                tx.getPartnerName(),
                tx.getPartnerPhone(),
                null,
                "Hoàn tiền cho giao dịch " + tx.getTransactionCode()
        );
        return toPaymentResponse(refundTx);
    }

    public List<CustomerDebtResponse> getCustomerDebts(String phone, String status) {
        List<CustomerDebt> list;
        if (phone != null && !phone.isBlank()) {
            list = customerDebtRepository.findByCustomerPhoneOrderByIdDesc(phone.trim());
        } else if (status != null && !status.isBlank()) {
            list = customerDebtRepository.findByStatusOrderByIdDesc(status.trim());
        } else {
            list = customerDebtRepository.findAllByOrderByIdDesc();
        }
        return list.stream().map(this::toCustomerDebtResponse).toList();
    }

    @Transactional
    public CustomerDebtResponse payCustomerDebt(Long debtId, DebtPayRequest request) {
        CustomerDebt debt = customerDebtRepository.findById(debtId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy công nợ khách hàng: " + debtId));
        if (debt.getRemainingAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Khoản công nợ đơn #" + debt.getOrderId() + " đã thanh toán đủ");
        }
        if (request.amount().compareTo(debt.getRemainingAmount()) > 0) {
            throw new IllegalArgumentException("Số tiền thu vượt quá số nợ còn lại (" + debt.getRemainingAmount() + ")");
        }

        debt.setPaidAmount(debt.getPaidAmount().add(request.amount()));
        debt.setRemainingAmount(debt.getRemainingAmount().subtract(request.amount()));
        debt.setStatus(debt.getRemainingAmount().compareTo(BigDecimal.ZERO) == 0 ? "PAID" : "PARTIAL");
        debt.setUpdatedAt(LocalDateTime.now());
        CustomerDebt saved = customerDebtRepository.save(debt);

        String method = normalizeMethod(request.method());
        String qr = ("QR".equals(method) || "BANK_TRANSFER".equals(method))
                ? buildQrUrl(request.amount(), "THUNO-DH" + debt.getOrderId())
                : null;
        String note = request.note() != null && !request.note().isBlank()
                ? request.note().trim()
                : "Thu nợ đơn hàng #" + debt.getOrderId();

        saveTransaction(
                "IN", "CUSTOMER_DEBT_COLLECT", method, "CONFIRMED",
                request.amount(), debt.getOrderId(), debt.getCustomerName(), debt.getCustomerPhone(), qr, note
        );
        return toCustomerDebtResponse(saved);
    }

    public List<SupplierDebtResponse> getSupplierDebts(Long supplierId, String status) {
        List<SupplierDebt> list;
        if (supplierId != null) {
            list = supplierDebtRepository.findBySupplierIdOrderByIdDesc(supplierId);
        } else if (status != null && !status.isBlank()) {
            list = supplierDebtRepository.findByStatusOrderByIdDesc(status.trim());
        } else {
            list = supplierDebtRepository.findAllByOrderByIdDesc();
        }
        return list.stream().map(this::toSupplierDebtResponse).toList();
    }

    @Transactional
    public SupplierDebtResponse paySupplierDebt(Long debtId, DebtPayRequest request) {
        SupplierDebt debt = supplierDebtRepository.findById(debtId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy công nợ nhà cung cấp: " + debtId));
        if (debt.getRemainingAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Khoản nợ phiếu " + debt.getReceiptCode() + " đã thanh toán đủ");
        }
        if (request.amount().compareTo(debt.getRemainingAmount()) > 0) {
            throw new IllegalArgumentException("Số tiền trả vượt quá số nợ còn lại (" + debt.getRemainingAmount() + ")");
        }

        debt.setPaidAmount(debt.getPaidAmount().add(request.amount()));
        debt.setRemainingAmount(debt.getRemainingAmount().subtract(request.amount()));
        debt.setStatus(debt.getRemainingAmount().compareTo(BigDecimal.ZERO) == 0 ? "PAID" : "PARTIAL");
        debt.setUpdatedAt(LocalDateTime.now());
        SupplierDebt saved = supplierDebtRepository.save(debt);

        String method = normalizeMethod(request.method());
        String note = request.note() != null && !request.note().isBlank()
                ? request.note().trim()
                : "Trả nợ nhà cung cấp phiếu " + debt.getReceiptCode();

        saveTransaction(
                "OUT", "SUPPLIER_DEBT_PAY", method, "CONFIRMED",
                request.amount(), debt.getImportReceiptId(), debt.getSupplierName(), null, null, note
        );
        return toSupplierDebtResponse(saved);
    }

    public PaymentSummaryResponse getSummary() {
        List<PaymentTransaction> allTx = txRepository.findAll();
        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expense = BigDecimal.ZERO;
        long pendingTx = 0;

        for (PaymentTransaction tx : allTx) {
            if ("PENDING".equals(tx.getStatus())) pendingTx++;
            if ("CONFIRMED".equals(tx.getStatus())) {
                if ("IN".equals(tx.getDirection())) {
                    income = income.add(tx.getAmount());
                } else if ("OUT".equals(tx.getDirection())) {
                    expense = expense.add(tx.getAmount());
                }
            }
        }

        List<CustomerDebt> cDebts = customerDebtRepository.findAll();
        BigDecimal customerReceivable = BigDecimal.ZERO;
        long openCustomerDebts = 0;
        for (CustomerDebt d : cDebts) {
            if (!"PAID".equals(d.getStatus()) && !"CANCELLED".equals(d.getStatus())) {
                customerReceivable = customerReceivable.add(d.getRemainingAmount());
                openCustomerDebts++;
            }
        }

        List<SupplierDebt> sDebts = supplierDebtRepository.findAll();
        BigDecimal supplierPayable = BigDecimal.ZERO;
        long openSupplierDebts = 0;
        for (SupplierDebt d : sDebts) {
            if (!"PAID".equals(d.getStatus()) && !"CANCELLED".equals(d.getStatus())) {
                supplierPayable = supplierPayable.add(d.getRemainingAmount());
                openSupplierDebts++;
            }
        }

        return new PaymentSummaryResponse(
                income, expense, customerReceivable, supplierPayable,
                pendingTx, openCustomerDebts, openSupplierDebts
        );
    }

    /**
     * Consumer RabbitMQ xử lý sự kiện đơn hàng mới từ Order Service:
     * ghi nhận giao dịch thu tiền và tạo Công nợ phải thu nếu khách chưa trả đủ.
     */
    @Transactional
    public void processOrderPayment(OrderPaymentMessage msg) {
        if (msg == null || msg.orderId() == null || msg.totalAmount() == null) {
            throw new IllegalArgumentException("Thiếu orderId hoặc totalAmount trong message thanh toán đơn hàng");
        }
        if (msg.totalAmount().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Tổng tiền đơn hàng không được âm");
        }

        String method = normalizeMethod(msg.paymentMethod());
        BigDecimal paid = msg.paidAmount() != null ? msg.paidAmount() : BigDecimal.ZERO;
        if (paid.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Số tiền đã trả không được âm");
        }
        if (paid.compareTo(msg.totalAmount()) > 0) {
            paid = msg.totalAmount();
        }
        BigDecimal remaining = msg.totalAmount().subtract(paid);
        boolean isOnlineCodUnpaid = "ONLINE".equalsIgnoreCase(msg.orderChannel())
                && "COD".equals(method)
                && paid.compareTo(BigDecimal.ZERO) == 0
                && msg.totalAmount().compareTo(BigDecimal.ZERO) > 0;

        if (!txRepository.existsByReferenceIdAndCategory(msg.orderId(), "SALE_RECEIPT")) {
            if (isOnlineCodUnpaid) {
                saveTransaction(
                        "IN", "SALE_RECEIPT", "COD", "PENDING", msg.totalAmount(),
                        msg.orderId(), msg.customerName(), msg.customerPhone(), null,
                        "Chờ thu tiền COD khi giao đơn hàng #" + msg.orderId()
                );
            } else if (paid.compareTo(BigDecimal.ZERO) > 0) {
                String txStatus = ("QR".equals(method) || "BANK_TRANSFER".equals(method)) ? "PENDING" : "CONFIRMED";
                String qr = ("QR".equals(method) || "BANK_TRANSFER".equals(method))
                        ? buildQrUrl(paid, "MITHORA-DH" + msg.orderId())
                        : null;
                saveTransaction(
                        "IN", "SALE_RECEIPT", method, txStatus, paid,
                        msg.orderId(), msg.customerName(), msg.customerPhone(), qr,
                        "Thanh toán đơn hàng #" + msg.orderId()
                );
            } else if ("QR".equals(method) || "BANK_TRANSFER".equals(method)) {
                saveTransaction(
                        "IN", "SALE_RECEIPT", method, "PENDING", msg.totalAmount(),
                        msg.orderId(), msg.customerName(), msg.customerPhone(),
                        buildQrUrl(msg.totalAmount(), "MITHORA-DH" + msg.orderId()),
                        "Chờ xác nhận CK/QR đơn hàng #" + msg.orderId()
                );
            }
        }

        if (!isOnlineCodUnpaid && remaining.compareTo(BigDecimal.ZERO) > 0 && !customerDebtRepository.existsByOrderId(msg.orderId())) {
            CustomerDebt debt = new CustomerDebt();
            debt.setOrderId(msg.orderId());
            debt.setCustomerId(msg.customerId());
            debt.setCustomerName(msg.customerName() != null ? msg.customerName() : "Khách lẻ");
            debt.setCustomerPhone(msg.customerPhone());
            debt.setTotalAmount(msg.totalAmount());
            debt.setPaidAmount(paid);
            debt.setRemainingAmount(remaining);
            debt.setDueDate(LocalDate.now().plusDays(15));
            debt.setStatus(paid.compareTo(BigDecimal.ZERO) > 0 ? "PARTIAL" : "UNPAID");
            debt.setNote("Công nợ đơn hàng #" + msg.orderId());
            customerDebtRepository.save(debt);
        }
    }

    /**
     * Consumer RabbitMQ xử lý sự kiện Phiếu nhập hàng từ Inventory Service.
     */
    @Transactional
    public void processImportPayment(ImportPaymentMessage msg) {
        if (msg == null || msg.importReceiptId() == null || msg.totalAmount() == null) {
            throw new IllegalArgumentException("Thiếu importReceiptId hoặc totalAmount trong message nhập hàng");
        }
        BigDecimal paid = msg.paidAmount() != null ? msg.paidAmount() : BigDecimal.ZERO;
        BigDecimal debtAmt = msg.debtAmount() != null ? msg.debtAmount() : msg.totalAmount().subtract(paid);

        if (paid.compareTo(BigDecimal.ZERO) > 0
                && !txRepository.existsByReferenceIdAndCategory(msg.importReceiptId(), "PURCHASE_PAYMENT")) {
            saveTransaction(
                    "OUT", "PURCHASE_PAYMENT", normalizeMethod(msg.paymentMethod()), "CONFIRMED",
                    paid, msg.importReceiptId(), msg.supplierName(), null, null,
                    "Chi tiền nhập hàng phiếu " + msg.receiptCode()
            );
        }

        if (debtAmt.compareTo(BigDecimal.ZERO) > 0 && !supplierDebtRepository.existsByImportReceiptId(msg.importReceiptId())) {
            SupplierDebt debt = new SupplierDebt();
            debt.setImportReceiptId(msg.importReceiptId());
            debt.setReceiptCode(msg.receiptCode());
            debt.setSupplierId(msg.supplierId() != null ? msg.supplierId() : 0L);
            debt.setSupplierName(msg.supplierName() != null ? msg.supplierName() : "Nhà cung cấp");
            debt.setTotalAmount(msg.totalAmount());
            debt.setPaidAmount(paid);
            debt.setRemainingAmount(debtAmt);
            debt.setDueDate(LocalDate.now().plusDays(30));
            debt.setStatus(paid.compareTo(BigDecimal.ZERO) > 0 ? "PARTIAL" : "UNPAID");
            debt.setNote("Công nợ nhập hàng phiếu " + msg.receiptCode());
            supplierDebtRepository.save(debt);
        }
    }

    @Transactional
    public void processSalaryPayment(SalaryPaymentMessage msg) {
        if (msg == null || msg.payrollId() == null || msg.netSalary() == null) {
            throw new IllegalArgumentException("Thiếu payrollId hoặc netSalary");
        }
        if (txRepository.existsByReferenceIdAndCategory(msg.payrollId(), "SALARY_PAY")) {
            return;
        }
        saveTransaction(
                "OUT", "SALARY_PAY", "BANK_TRANSFER", "CONFIRMED",
                msg.netSalary(), msg.payrollId(), msg.employeeName(), null, null,
                "Chi trả lương tháng " + msg.month() + " - " + msg.employeeName()
        );
    }

    /**
     * Consumer RabbitMQ xử lý khi đơn hàng bị hủy: đóng công nợ khách hàng còn mở & hủy giao dịch PENDING.
     */
    @Transactional
    public void cancelOrderPaymentAndDebt(OrderCancelPaymentMessage msg) {
        if (msg == null || msg.orderId() == null) {
            throw new IllegalArgumentException("Thiếu orderId trong message hủy thanh toán đơn hàng");
        }
        Long orderId = msg.orderId();

        customerDebtRepository.findAll().stream()
                .filter(d -> orderId.equals(d.getOrderId()))
                .filter(d -> !"PAID".equals(d.getStatus()) && !"CANCELLED".equals(d.getStatus()))
                .forEach(debt -> {
                    debt.setStatus("CANCELLED");
                    debt.setRemainingAmount(BigDecimal.ZERO);
                    debt.setNote("Đơn hàng #" + orderId + " đã hủy"
                            + (msg.reason() != null && !msg.reason().isBlank() ? " (" + msg.reason() + ")" : ""));
                    debt.setUpdatedAt(LocalDateTime.now());
                    customerDebtRepository.save(debt);
                    log.info("Đã đóng công nợ khách hàng cho đơn hủy #{}", orderId);
                });

        txRepository.findByReferenceIdAndCategory(orderId, "SALE_RECEIPT").stream()
                .filter(tx -> "PENDING".equals(tx.getStatus()))
                .forEach(tx -> {
                    tx.setStatus("CANCELLED");
                    tx.setNote("Đã hủy cùng đơn hàng #" + orderId);
                    txRepository.save(tx);
                    log.info("Đã hủy giao dịch chờ {} của đơn #{}", tx.getTransactionCode(), orderId);
                });
    }

    /**
     * Consumer RabbitMQ xử lý khi đơn hàng chuyển sang COMPLETED: xác nhận thu tiền COD từ PENDING -> CONFIRMED.
     */
    @Transactional
    public void completeOrderPayment(OrderCompletePaymentMessage msg) {
        if (msg == null || msg.orderId() == null) {
            throw new IllegalArgumentException("Thiếu orderId trong message xác nhận thu tiền đơn hàng");
        }
        Long orderId = msg.orderId();
        List<PaymentTransaction> receipts = txRepository.findByReferenceIdAndCategory(orderId, "SALE_RECEIPT");
        if (receipts.isEmpty()) {
            BigDecimal collected = msg.collectedAmount() != null ? msg.collectedAmount() : BigDecimal.ZERO;
            if ("COD".equalsIgnoreCase(msg.paymentMethod()) && collected.compareTo(BigDecimal.ZERO) > 0) {
                saveTransaction(
                        "IN", "SALE_RECEIPT", "COD", "CONFIRMED", collected,
                        orderId, null, null, null,
                        "Đã thu tiền COD khi hoàn thành đơn hàng #" + orderId
                );
            }
            return;
        }
        for (PaymentTransaction tx : receipts) {
            if ("COD".equalsIgnoreCase(tx.getMethod()) && "PENDING".equals(tx.getStatus())) {
                tx.setStatus("CONFIRMED");
                tx.setNote("Đã thu tiền COD khi hoàn thành đơn hàng #" + orderId);
                txRepository.save(tx);
                log.info("Đã xác nhận thu tiền COD {} của đơn #{}", tx.getTransactionCode(), orderId);
            }
        }
    }

    public String buildQrUrl(BigDecimal amount, String info) {
        String encodedInfo = URLEncoder.encode(info, StandardCharsets.UTF_8);
        String encodedName = URLEncoder.encode("MITHORA MART", StandardCharsets.UTF_8);
        return "https://img.vietqr.io/image/MB-0901234567-compact2.png?amount="
                + amount.longValue() + "&addInfo=" + encodedInfo + "&accountName=" + encodedName;
    }

    private PaymentTransaction saveTransaction(
            String direction, String category, String method, String status,
            BigDecimal amount, Long referenceId, String partnerName, String partnerPhone,
            String qrPayload, String note) {
        PaymentTransaction tx = new PaymentTransaction();
        tx.setTransactionCode("GD-" + LocalDateTime.now().format(CODE_FMT) + "-" + SEQ.incrementAndGet());
        tx.setDirection(direction);
        tx.setCategory(category);
        tx.setMethod(method);
        tx.setStatus(status);
        tx.setAmount(amount);
        tx.setReferenceId(referenceId);
        tx.setPartnerName(partnerName);
        tx.setPartnerPhone(partnerPhone);
        tx.setQrPayload(qrPayload);
        tx.setNote(note);
        tx.setCreatedAt(LocalDateTime.now());
        return txRepository.save(tx);
    }

    private String normalizeMethod(String method) {
        if (method == null || method.isBlank()) return "CASH";
        return method.trim().toUpperCase();
    }

    private PaymentResponse toPaymentResponse(PaymentTransaction t) {
        return new PaymentResponse(
                t.getId(), t.getTransactionCode(), t.getDirection(), t.getCategory(),
                t.getMethod(), t.getStatus(), t.getAmount(), t.getReferenceId(),
                t.getPartnerName(), t.getPartnerPhone(), t.getQrPayload(), t.getNote(), t.getCreatedAt()
        );
    }

    private CustomerDebtResponse toCustomerDebtResponse(CustomerDebt d) {
        return new CustomerDebtResponse(
                d.getId(), d.getOrderId(), d.getCustomerId(), d.getCustomerName(), d.getCustomerPhone(),
                d.getTotalAmount(), d.getPaidAmount(), d.getRemainingAmount(),
                d.getDueDate(), d.getStatus(), d.getNote(), d.getCreatedAt(), d.getUpdatedAt()
        );
    }

    private SupplierDebtResponse toSupplierDebtResponse(SupplierDebt d) {
        return new SupplierDebtResponse(
                d.getId(), d.getImportReceiptId(), d.getReceiptCode(), d.getSupplierId(), d.getSupplierName(),
                d.getTotalAmount(), d.getPaidAmount(), d.getRemainingAmount(),
                d.getDueDate(), d.getStatus(), d.getNote(), d.getCreatedAt(), d.getUpdatedAt()
        );
    }
}
