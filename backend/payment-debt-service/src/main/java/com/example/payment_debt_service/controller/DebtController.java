package com.example.payment_debt_service.controller;

import com.example.payment_debt_service.dto.CustomerDebtResponse;
import com.example.payment_debt_service.dto.DebtPayRequest;
import com.example.payment_debt_service.dto.SupplierDebtResponse;
import com.example.payment_debt_service.service.PaymentDebtService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/debts")
public class DebtController {

    private final PaymentDebtService service;

    public DebtController(PaymentDebtService service) {
        this.service = service;
    }

    @GetMapping("/customers")
    public List<CustomerDebtResponse> getCustomerDebts(
            @RequestParam(required = false) String phone,
            @RequestParam(required = false) String status) {
        return service.getCustomerDebts(phone, status);
    }

    @PostMapping("/customers/{id}/pay")
    public CustomerDebtResponse payCustomerDebt(
            @PathVariable Long id,
            @Valid @RequestBody DebtPayRequest request) {
        return service.payCustomerDebt(id, request);
    }

    @GetMapping("/suppliers")
    public List<SupplierDebtResponse> getSupplierDebts(
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) String status) {
        return service.getSupplierDebts(supplierId, status);
    }

    @PostMapping("/suppliers/{id}/pay")
    public SupplierDebtResponse paySupplierDebt(
            @PathVariable Long id,
            @Valid @RequestBody DebtPayRequest request) {
        return service.paySupplierDebt(id, request);
    }
}
