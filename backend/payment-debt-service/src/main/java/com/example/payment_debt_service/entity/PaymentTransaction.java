package com.example.payment_debt_service.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_transactions")
public class PaymentTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String transactionCode;

    // IN (thu tiền) | OUT (chi tiền)
    @Column(nullable = false, length = 10)
    private String direction;

    // SALE_RECEIPT | PURCHASE_PAYMENT | CUSTOMER_DEBT_COLLECT | SUPPLIER_DEBT_PAY | REFUND | SALARY_PAY
    @Column(nullable = false, length = 40)
    private String category;

    // CASH | BANK_TRANSFER | QR | COD
    @Column(nullable = false, length = 30)
    private String method;

    // PENDING | CONFIRMED | REFUNDED
    @Column(nullable = false, length = 20)
    private String status = "CONFIRMED";

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    private Long referenceId;

    @Column(length = 150)
    private String partnerName;

    @Column(length = 30)
    private String partnerPhone;

    @Column(length = 500)
    private String qrPayload;

    @Column(length = 255)
    private String note;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public PaymentTransaction() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTransactionCode() { return transactionCode; }
    public void setTransactionCode(String transactionCode) { this.transactionCode = transactionCode; }
    public String getDirection() { return direction; }
    public void setDirection(String direction) { this.direction = direction; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public Long getReferenceId() { return referenceId; }
    public void setReferenceId(Long referenceId) { this.referenceId = referenceId; }
    public String getPartnerName() { return partnerName; }
    public void setPartnerName(String partnerName) { this.partnerName = partnerName; }
    public String getPartnerPhone() { return partnerPhone; }
    public void setPartnerPhone(String partnerPhone) { this.partnerPhone = partnerPhone; }
    public String getQrPayload() { return qrPayload; }
    public void setQrPayload(String qrPayload) { this.qrPayload = qrPayload; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
