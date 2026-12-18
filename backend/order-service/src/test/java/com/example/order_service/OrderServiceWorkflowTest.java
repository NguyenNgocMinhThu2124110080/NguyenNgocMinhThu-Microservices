package com.example.order_service;

import com.example.order_service.client.CustomerClient;
import com.example.order_service.client.InventoryClient;
import com.example.order_service.client.ProductClient;
import com.example.order_service.dto.*;
import com.example.order_service.entity.Order;
import com.example.order_service.messaging.EmailProducer;
import com.example.order_service.messaging.InventoryProducer;
import com.example.order_service.messaging.OrderEventProducer;
import com.example.order_service.repository.OrderRepository;
import com.example.order_service.service.OrderService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceWorkflowTest {

    @Mock private OrderRepository repository;
    @Mock private ProductClient productClient;
    @Mock private InventoryClient inventoryClient;
    @Mock private CustomerClient customerClient;
    @Mock private InventoryProducer inventoryProducer;
    @Mock private OrderEventProducer orderEventProducer;
    @Mock private EmailProducer emailProducer;

    @InjectMocks
    private OrderService orderService;

    @Test
    void onlineCodOrderShouldStartPendingWithZeroPaidAndOnlineChannelMessage() {
        when(productClient.getById(1L)).thenReturn(
                new ProductResponse(1L, "Mi Hao Hao", BigDecimal.valueOf(5000), true)
        );
        when(inventoryClient.getByProductId(1L)).thenReturn(
                new InventoryResponse(1L, 1L, "Mi Hao Hao", 50, 10, false, LocalDateTime.now())
        );
        when(repository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(101L);
            return o;
        });

        OrderRequest request = new OrderRequest(
                "Minh Thu", "0901234567", "Q1 TPHCM", "COD", null,
                List.of(new OrderItemRequest(1L, 2)),
                null, 0, BigDecimal.ZERO, null, "ONLINE"
        );

        OrderResponse response = orderService.createOrder(request);

        assertEquals("PENDING", response.status());
        assertEquals(BigDecimal.ZERO, response.paidAmount());
        assertEquals(BigDecimal.valueOf(10000), response.finalAmount());

        ArgumentCaptor<OrderPaymentMessage> paymentCaptor = ArgumentCaptor.forClass(OrderPaymentMessage.class);
        verify(orderEventProducer).sendOrderPayment(paymentCaptor.capture());
        assertEquals("ONLINE", paymentCaptor.getValue().orderChannel());
        assertEquals(BigDecimal.ZERO, paymentCaptor.getValue().paidAmount());
    }

    @Test
    void posCashOrderShouldCompleteImmediatelyWithFullPayment() {
        when(productClient.getById(2L)).thenReturn(
                new ProductResponse(2L, "Sua TH", BigDecimal.valueOf(30000), true)
        );
        when(inventoryClient.getByProductId(2L)).thenReturn(
                new InventoryResponse(2L, 2L, "Sua TH", 20, 5, false, LocalDateTime.now())
        );
        when(repository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(102L);
            return o;
        });

        OrderRequest request = new OrderRequest(
                "Khach le", "0900000000", "Quay POS", "CASH", null,
                List.of(new OrderItemRequest(2L, 1)),
                null, 0, BigDecimal.ZERO, BigDecimal.valueOf(30000), "POS"
        );

        OrderResponse response = orderService.createOrder(request);

        assertEquals("COMPLETED", response.status());
        assertEquals(BigDecimal.valueOf(30000), response.paidAmount());
    }

    @Test
    void updateStatusShouldRejectSkippingFromPendingToShippingAndCompleteCodFlow() {
        Order order = new Order();
        order.setId(105L);
        order.setCustomerName("Thu");
        order.setCustomerPhone("0901234567");
        order.setShippingAddress("Q1");
        order.setOrderChannel("ONLINE");
        order.setPaymentMethod("COD");
        order.setStatus("PENDING");
        order.setTotalAmount(BigDecimal.valueOf(40000));
        order.setFinalAmount(BigDecimal.valueOf(40000));
        order.setPaidAmount(BigDecimal.ZERO);

        when(repository.findById(105L)).thenReturn(Optional.of(order));
        when(repository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThrows(IllegalStateException.class, () ->
                orderService.updateStatus(105L, new OrderStatusRequest("SHIPPING"))
        );

        assertEquals("CONFIRMED", orderService.updateStatus(105L, new OrderStatusRequest("CONFIRMED")).status());
        assertEquals("SHIPPING", orderService.updateStatus(105L, new OrderStatusRequest("SHIPPING")).status());

        OrderResponse completed = orderService.updateStatus(105L, new OrderStatusRequest("COMPLETED"));
        assertEquals("COMPLETED", completed.status());
        assertEquals(BigDecimal.valueOf(40000), completed.paidAmount());

        verify(orderEventProducer).sendOrderCompletePayment(
                new OrderCompletePaymentMessage(105L, BigDecimal.valueOf(40000), "COD")
        );
    }

    @Test
    void cancelOrderShouldSendPointsRollbackEvent() {
        Order order = new Order();
        order.setId(106L);
        order.setCustomerId(5L);
        order.setCustomerName("Bao");
        order.setCustomerPhone("0912345678");
        order.setShippingAddress("Q3");
        order.setOrderChannel("ONLINE");
        order.setPaymentMethod("COD");
        order.setStatus("CONFIRMED");
        order.setTotalAmount(BigDecimal.valueOf(50000));
        order.setFinalAmount(BigDecimal.valueOf(50000));

        when(repository.findById(106L)).thenReturn(Optional.of(order));
        when(repository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderResponse cancelled = orderService.cancelOrder(106L, "Khach doi y");

        assertEquals("CANCELLED", cancelled.status());
        verify(orderEventProducer).sendOrderCancelPayment(any(OrderCancelPaymentMessage.class));
        verify(orderEventProducer).sendOrderCancelPoints(
                new OrderCancelPointsMessage(106L, 5L, "0912345678", BigDecimal.valueOf(50000))
        );
    }
}
