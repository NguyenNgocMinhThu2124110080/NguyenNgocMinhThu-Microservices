package com.example.customer_service;

import com.example.customer_service.dto.OrderCancelPointsMessage;
import com.example.customer_service.entity.Customer;
import com.example.customer_service.entity.PointTransaction;
import com.example.customer_service.repository.CustomerRepository;
import com.example.customer_service.repository.PointRuleRepository;
import com.example.customer_service.repository.PointTransactionRepository;
import com.example.customer_service.service.CustomerService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
class CustomerServiceCancelPointsTest {

    @Mock private CustomerRepository customerRepository;
    @Mock private PointRuleRepository ruleRepository;
    @Mock private PointTransactionRepository transactionRepository;

    @InjectMocks
    private CustomerService customerService;

    @Test
    void processOrderCancelPointsShouldRefundRedeemedAndRevokeEarnedPoints() {
        Customer customer = new Customer();
        customer.setId(5L);
        customer.setFullName("Tran Quoc Bao");
        customer.setPhone("0912345678");
        customer.setPoints(15); // 20 - 10 (REDEEM) + 5 (EARN)
        customer.setTotalSpent(BigDecimal.valueOf(1050000));
        customer.setTier("SILVER");

        PointTransaction redeemTx = new PointTransaction();
        redeemTx.setCustomerId(5L);
        redeemTx.setOrderId(201L);
        redeemTx.setType("REDEEM");
        redeemTx.setPointsChange(-10);

        PointTransaction earnTx = new PointTransaction();
        earnTx.setCustomerId(5L);
        earnTx.setOrderId(201L);
        earnTx.setType("EARN");
        earnTx.setPointsChange(5);

        when(transactionRepository.findByOrderId(201L)).thenReturn(List.of(redeemTx, earnTx));
        when(customerRepository.findById(5L)).thenReturn(Optional.of(customer));
        when(transactionRepository.existsByOrderIdAndCustomerIdAndType(eq(201L), eq(5L), anyString()))
                .thenReturn(false);
        when(customerRepository.save(any(Customer.class))).thenAnswer(inv -> inv.getArgument(0));

        customerService.processOrderCancelPoints(
                new OrderCancelPointsMessage(201L, 5L, "0912345678", BigDecimal.valueOf(60000))
        );

        // 15 + 10 (refunded) - 5 (revoked) = 20
        assertEquals(20, customer.getPoints());
        assertEquals(BigDecimal.valueOf(990000), customer.getTotalSpent());
        assertEquals("STANDARD", customer.getTier());
        verify(transactionRepository, times(2)).save(any(PointTransaction.class));
    }

    @Test
    void processOrderCancelPointsShouldBeIdempotentWhenAlreadyProcessed() {
        Customer customer = new Customer();
        customer.setId(5L);
        customer.setPoints(20);

        when(transactionRepository.findByOrderId(201L)).thenReturn(List.of());
        when(customerRepository.findById(5L)).thenReturn(Optional.of(customer));
        when(transactionRepository.existsByOrderIdAndCustomerIdAndType(201L, 5L, "CANCEL_REFUND"))
                .thenReturn(true);

        customerService.processOrderCancelPoints(
                new OrderCancelPointsMessage(201L, 5L, "0912345678", BigDecimal.valueOf(60000))
        );

        assertEquals(20, customer.getPoints());
        verify(transactionRepository, never()).save(any(PointTransaction.class));
    }
}
