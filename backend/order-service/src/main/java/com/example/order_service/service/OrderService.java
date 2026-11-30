package com.example.order_service.service;

import com.example.order_service.client.ProductClient;
import com.example.order_service.dto.OrderItemRequest;
import com.example.order_service.dto.OrderRequest;
import com.example.order_service.dto.OrderResponse;
import com.example.order_service.dto.ProductResponse;
import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderItem;
import com.example.order_service.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class OrderService {

    private final OrderRepository repository;
    private final ProductClient productClient;

    public OrderService(
            OrderRepository repository,
            ProductClient productClient) {
        this.repository = repository;
        this.productClient = productClient;
    }

    public ProductResponse getProduct(Long productId) {
        return productClient.getById(productId);
    }

    public List<Order> getAll() {
        return repository.findAll();
    }

    public Optional<Order> getById(Long id) {
        return repository.findById(id);
    }

    public List<Order> getByStatus(String status) {
        return repository.findByStatus(status);
    }

    public List<Order> getByCustomerPhone(String phone) {
        return repository.findByCustomerPhone(phone);
    }

    @Transactional
    public OrderResponse createOrder(OrderRequest request) {
        BigDecimal totalAmount = BigDecimal.ZERO;

        Order order = new Order();
        order.setCustomerName(request.customerName());
        order.setCustomerPhone(request.customerPhone());
        order.setShippingAddress(request.shippingAddress());
        order.setPaymentMethod(
                request.paymentMethod() != null && !request.paymentMethod().isBlank()
                        ? request.paymentMethod()
                        : "COD"
        );
        order.setNotes(request.notes());
        order.setStatus("PENDING");
        order.setOrderDate(LocalDateTime.now());

        for (OrderItemRequest item : request.items()) {
            // Gọi Product Service
            ProductResponse product = productClient.getById(item.productId());

            // Tính thành tiền
            BigDecimal amount = product.price()
                    .multiply(BigDecimal.valueOf(item.quantity()));

            // Tính tổng tiền đơn hàng
            totalAmount = totalAmount.add(amount);

            // Tạo OrderItem tương ứng
            OrderItem orderItem = new OrderItem();
            orderItem.setProductId(product.id());
            orderItem.setProductName(product.name());
            orderItem.setPrice(product.price());
            orderItem.setQuantity(item.quantity());
            orderItem.setSubtotal(amount);
            order.addItem(orderItem);
        }

        order.setTotalAmount(totalAmount);

        Order saved = repository.save(order);
        return toResponse(saved);
    }

    private OrderResponse toResponse(Order order) {
        List<OrderResponse.OrderItemResponse> itemResponses = order.getItems()
                .stream()
                .map(item -> new OrderResponse.OrderItemResponse(
                        item.getId(),
                        item.getProductId(),
                        item.getProductName(),
                        item.getPrice(),
                        item.getQuantity(),
                        item.getSubtotal()
                ))
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getShippingAddress(),
                order.getPaymentMethod(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getNotes(),
                order.getOrderDate(),
                itemResponses
        );
    }

    @Transactional
    public Optional<Order> update(Long id, Order orderDetails) {
        return repository.findById(id).map(existing -> {
            existing.setCustomerName(orderDetails.getCustomerName());
            existing.setCustomerPhone(orderDetails.getCustomerPhone());
            existing.setShippingAddress(orderDetails.getShippingAddress());
            if (orderDetails.getPaymentMethod() != null) {
                existing.setPaymentMethod(orderDetails.getPaymentMethod());
            }
            if (orderDetails.getStatus() != null) {
                existing.setStatus(orderDetails.getStatus());
            }
            if (orderDetails.getNotes() != null) {
                existing.setNotes(orderDetails.getNotes());
            }
            return repository.save(existing);
        });
    }

    @Transactional
    public Optional<Order> updateStatus(Long id, String newStatus) {
        return repository.findById(id).map(existing -> {
            existing.setStatus(newStatus);
            return repository.save(existing);
        });
    }

    @Transactional
    public boolean delete(Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
            return true;
        }
        return false;
    }
}
