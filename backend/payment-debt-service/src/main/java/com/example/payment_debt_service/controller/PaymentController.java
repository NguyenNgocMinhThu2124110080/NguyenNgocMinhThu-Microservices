package com.example.payment_debt_service.controller;

import com.example.payment_debt_service.dto.PaymentRequest;
import com.example.payment_debt_service.dto.PaymentResponse;
import com.example.payment_debt_service.dto.PaymentSummaryResponse;
import com.example.payment_debt_service.service.PaymentDebtService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentDebtService service;

    public PaymentController(PaymentDebtService service) {
        this.service = service;
    }

    @GetMapping
    public List<PaymentResponse> getAll(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        return service.getAllPayments(category, status, search);
    }

    @GetMapping("/page")
    public Page<PaymentResponse> getPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        return service.getPaymentsPage(category, status, search, page, size);
    }

    @GetMapping("/{id}")
    public PaymentResponse getById(@PathVariable Long id) {
        return service.getPaymentById(id);
    }

    @GetMapping("/summary")
    public PaymentSummaryResponse getSummary() {
        return service.getSummary();
    }

    @GetMapping("/qr-preview")
    public Map<String, String> getQrPreview(
            @RequestParam BigDecimal amount,
            @RequestParam(defaultValue = "MITHORA-PAY") String info) {
        return Map.of(
                "bank", "MB Bank (Ngân hàng Quân Đội)",
                "accountNumber", "0901234567",
                "accountName", "MITHORA MART",
                "amount", amount.toPlainString(),
                "info", info,
                "qrUrl", service.buildQrUrl(amount, info)
        );
    }

    @PostMapping
    public ResponseEntity<PaymentResponse> create(@Valid @RequestBody PaymentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createManualPayment(request));
    }

    @PatchMapping("/{id}/confirm")
    public PaymentResponse confirm(@PathVariable Long id) {
        return service.confirmPayment(id);
    }

    @PatchMapping("/{id}/refund")
    public PaymentResponse refund(@PathVariable Long id) {
        return service.refundPayment(id);
    }
}
