package com.example.payment_debt_service;

import com.example.payment_debt_service.dto.OrderCompletePaymentMessage;
import com.example.payment_debt_service.dto.OrderPaymentMessage;
import com.example.payment_debt_service.entity.CustomerDebt;
import com.example.payment_debt_service.entity.PaymentTransaction;
import com.example.payment_debt_service.repository.CustomerDebtRepository;
import com.example.payment_debt_service.repository.PaymentTransactionRepository;
import com.example.payment_debt_service.repository.SupplierDebtRepository;
import com.example.payment_debt_service.service.PaymentDebtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentDebtServiceWorkflowTest {

    @Mock private PaymentTransactionRepository txRepository;
    @Mock private CustomerDebtRepository customerDebtRepository;
    @Mock private SupplierDebtRepository supplierDebtRepository;

    @InjectMocks
    private PaymentDebtService service;

    @Test
    void onlineCodUnpaidShouldCreatePendingTransactionWithoutCustomerDebt() {
        when(txRepository.existsByReferenceIdAndCategory(10L, "SALE_RECEIPT")).thenReturn(false);

        service.processOrderPayment(new OrderPaymentMessage(
                10L, 1L, "Thu", "0901234567",
                BigDecimal.valueOf(80000), BigDecimal.ZERO, "COD", "ONLINE", null
        ));

        ArgumentCaptor<PaymentTransaction> txCaptor = ArgumentCaptor.forClass(PaymentTransaction.class);
        verify(txRepository).save(txCaptor.capture());
        assertEquals("COD", txCaptor.getValue().getMethod());
        assertEquals("PENDING", txCaptor.getValue().getStatus());
        assertEquals(BigDecimal.valueOf(80000), txCaptor.getValue().getAmount());
        verify(customerDebtRepository, never()).save(any(CustomerDebt.class));
    }

    @Test
    void posUnpaidShouldCreateCustomerDebt() {
        when(txRepository.existsByReferenceIdAndCategory(11L, "SALE_RECEIPT")).thenReturn(false);
        when(customerDebtRepository.existsByOrderId(11L)).thenReturn(false);

        service.processOrderPayment(new OrderPaymentMessage(
                11L, 2L, "Nam", "0908881122",
                BigDecimal.valueOf(60000), BigDecimal.ZERO, "CASH", "POS", "Ghi no"
        ));

        verify(customerDebtRepository).save(any(CustomerDebt.class));
    }

    @Test
    void completeOrderPaymentShouldConfirmPendingCodReceipt() {
        PaymentTransaction pendingCod = new PaymentTransaction();
        pendingCod.setId(99L);
        pendingCod.setTransactionCode("GD-COD-99");
        pendingCod.setMethod("COD");
        pendingCod.setStatus("PENDING");
        pendingCod.setAmount(BigDecimal.valueOf(80000));

        when(txRepository.findByReferenceIdAndCategory(10L, "SALE_RECEIPT"))
                .thenReturn(List.of(pendingCod));

        service.completeOrderPayment(new OrderCompletePaymentMessage(10L, BigDecimal.valueOf(80000), "COD"));

        assertEquals("CONFIRMED", pendingCod.getStatus());
        verify(txRepository).save(pendingCod);
    }

    @Test
    void refundPaymentShouldRejectNonConfirmedTransaction() {
        PaymentTransaction pendingTx = new PaymentTransaction();
        pendingTx.setId(55L);
        pendingTx.setStatus("PENDING");

        when(txRepository.findById(55L)).thenReturn(Optional.of(pendingTx));

        assertThrows(IllegalArgumentException.class, () -> service.refundPayment(55L));
    }
}
