package com.example.order_service.service;

import com.example.order_service.dto.OrderStatusRequest;
import com.example.order_service.dto.OrderUpdateRequest;
import com.example.order_service.exception.ResourceNotFoundException;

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

    @Transactional(readOnly = true)
    public List<OrderResponse> getAll() {
        return repository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getById(Long id) {
        return repository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + id));
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getByStatus(String status) {
        return repository.findByStatus(status).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getByCustomerPhone(String phone) {
        return repository.findByCustomerPhone(phone).stream()
                .map(this::toResponse)
                .toList();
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
    public OrderResponse update(Long id, OrderUpdateRequest request) {
        Order existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + id));
        existing.setCustomerName(request.customerName().trim());
        existing.setCustomerPhone(request.customerPhone().trim());
        existing.setShippingAddress(request.shippingAddress().trim());
        if (request.paymentMethod() != null && !request.paymentMethod().isBlank()) {
            existing.setPaymentMethod(request.paymentMethod().trim());
        }
        if (request.status() != null && !request.status().isBlank()) {
            existing.setStatus(request.status().trim());
        }
        if (request.notes() != null) {
            existing.setNotes(request.notes().trim());
        }
        return toResponse(repository.save(existing));
    }

    @Transactional
    public OrderResponse updateStatus(Long id, OrderStatusRequest request) {
        Order existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + id));
        existing.setStatus(request.status().trim());
        return toResponse(repository.save(existing));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy đơn hàng: " + id);
        }
        repository.deleteById(id);
    }
}
