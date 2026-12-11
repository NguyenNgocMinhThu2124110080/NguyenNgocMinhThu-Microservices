package com.example.payment_debt_service.dto;

import java.math.BigDecimal;

public record PaymentSummaryResponse(
        BigDecimal totalIncome,
        BigDecimal totalExpense,
        BigDecimal totalCustomerReceivable,
        BigDecimal totalSupplierPayable,
        long pendingTransactions,
        long openCustomerDebts,
        long openSupplierDebts
) {}
