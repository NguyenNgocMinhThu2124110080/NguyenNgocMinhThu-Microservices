package com.example.customer_service.controller;

import com.example.customer_service.dto.*;
import com.example.customer_service.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST API quản lý Khách hàng & Điểm thưởng (port 8084).
 */
@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService service;

    public CustomerController(CustomerService service) {
        this.service = service;
    }

    @GetMapping
    public List<CustomerResponse> getAll(@RequestParam(required = false) String search) {
        return service.getAll(search);
    }

    @GetMapping("/{id}")
    public CustomerResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @GetMapping("/phone/{phone}")
    public CustomerResponse getByPhone(@PathVariable String phone) {
        return service.getByPhone(phone);
    }

    @PostMapping
    public ResponseEntity<CustomerResponse> create(@Valid @RequestBody CustomerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PostMapping("/register-or-login")
    public CustomerResponse registerOrLogin(@Valid @RequestBody CustomerRequest request) {
        return service.registerOrLogin(request);
    }

    @PutMapping("/{id}")
    public CustomerResponse update(@PathVariable Long id, @Valid @RequestBody CustomerRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/point-rules")
    public PointRuleResponse getPointRules() {
        return service.getActiveRule();
    }

    @PutMapping("/point-rules")
    public PointRuleResponse updatePointRules(@Valid @RequestBody PointRuleRequest request) {
        return service.updateRule(request);
    }

    @GetMapping("/transactions")
    public List<PointTransactionResponse> getTransactions(@RequestParam(required = false) Long customerId) {
        return service.getTransactions(customerId);
    }

    @PostMapping("/points/adjust")
    public CustomerResponse adjustPoints(@Valid @RequestBody PointAdjustRequest request) {
        return service.adjustPoints(request);
    }

    @PostMapping("/points/preview-redeem")
    public RedeemPreviewResponse previewRedeem(@Valid @RequestBody RedeemPreviewRequest request) {
        return service.previewRedeem(request);
    }
}
