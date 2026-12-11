package com.example.order_service.service;

import com.example.order_service.dto.OrderStatusRequest;
import com.example.order_service.dto.OrderUpdateRequest;
import com.example.order_service.exception.ResourceNotFoundException;

import com.example.order_service.client.CustomerClient;
import com.example.order_service.client.InventoryClient;
import com.example.order_service.client.ProductClient;
import com.example.order_service.dto.CustomerPointsMessage;
import com.example.order_service.dto.CustomerRedeemPreview;
import com.example.order_service.dto.InventoryResponse;
import com.example.order_service.dto.OrderItemRequest;
import com.example.order_service.dto.OrderPaymentMessage;
import com.example.order_service.dto.OrderRequest;
import com.example.order_service.dto.OrderResponse;
import com.example.order_service.dto.OrderStockMessage;
import com.example.order_service.dto.ProductResponse;
import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderItem;
import com.example.order_service.exception.InsufficientStockException;
import com.example.order_service.messaging.InventoryProducer;
import com.example.order_service.messaging.OrderEventProducer;
import com.example.order_service.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.ResourceAccessException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class OrderService {

    private final OrderRepository repository;
    private final ProductClient productClient;
    private final InventoryClient inventoryClient;
    private final CustomerClient customerClient;
    private final InventoryProducer inventoryProducer;
    private final OrderEventProducer orderEventProducer;

    public OrderService(
            OrderRepository repository,
            ProductClient productClient,
            InventoryClient inventoryClient,
            CustomerClient customerClient,
            InventoryProducer inventoryProducer,
            OrderEventProducer orderEventProducer) {
        this.repository = repository;
        this.productClient = productClient;
        this.inventoryClient = inventoryClient;
        this.customerClient = customerClient;
        this.inventoryProducer = inventoryProducer;
        this.orderEventProducer = orderEventProducer;
    }

    public ProductResponse getProduct(Long productId) {
        return productClient.getById(productId);
    }

    public InventoryResponse getInventory(Long productId) {
        return inventoryClient.getByProductId(productId);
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

    /**
     * Quy trình tạo đơn hàng kết hợp giao tiếp đồng bộ (RestClient) và bất đồng bộ (RabbitMQ):
     * 1. Gọi Product Service (8081) lấy thông tin & giá bán.
     * 2. Gọi Inventory Service (8083) kiểm tra tồn kho (nếu service kho đang tạm tắt thì bỏ qua bước chặn,
     *    để đơn vẫn tạo được và message chờ sẵn trong RabbitMQ).
     * 3. Gọi Customer Service (8084) kiểm tra đổi điểm thưởng nếu có (usedPoints > 0).
     * 4. Lưu đơn hàng vào SQL Server (order_db).
     * 5. Gửi các message bất đồng bộ qua RabbitMQ tới Inventory (trừ kho), Customer (cộng/trừ điểm) và Payment (thu/công nợ).
     */
    @Transactional
    public OrderResponse createOrder(OrderRequest request) {
        BigDecimal subtotalAmount = BigDecimal.ZERO;

        Order order = new Order();
        order.setCustomerName(request.customerName());
        order.setCustomerPhone(request.customerPhone());
        order.setShippingAddress(request.shippingAddress());
        String paymentMethod = request.paymentMethod() != null && !request.paymentMethod().isBlank()
                ? request.paymentMethod().trim()
                : "COD";
        order.setPaymentMethod(paymentMethod);
        String channel = request.orderChannel() != null && !request.orderChannel().isBlank()
                ? request.orderChannel().trim().toUpperCase()
                : "ONLINE";
        order.setOrderChannel(channel);
        order.setNotes(request.notes());
        order.setOrderDate(LocalDateTime.now());

        // Gom tổng số lượng đặt theo từng productId (tránh trường hợp 1 đơn chọn trùng 1 SP nhiều dòng)
        Map<Long, Integer> requestedQtyByProduct = new LinkedHashMap<>();
        Map<Long, String> productNames = new HashMap<>();

        for (OrderItemRequest item : request.items()) {
            // Bước 1: Gọi đồng bộ Product Service qua RestClient để lấy tên và đơn giá chuẩn
            ProductResponse product = productClient.getById(item.productId());
            requestedQtyByProduct.merge(product.id(), item.quantity(), Integer::sum);
            productNames.put(product.id(), product.name());

            // Tính thành tiền từng dòng và cộng vào tổng tiền hàng
            BigDecimal amount = product.price()
                    .multiply(BigDecimal.valueOf(item.quantity()));
            subtotalAmount = subtotalAmount.add(amount);

            // Tạo chi tiết đơn hàng (OrderItem)
            OrderItem orderItem = new OrderItem();
            orderItem.setProductId(product.id());
            orderItem.setProductName(product.name());
            orderItem.setPrice(product.price());
            orderItem.setQuantity(item.quantity());
            orderItem.setSubtotal(amount);
            order.addItem(orderItem);
        }

        // Bước 2: Kiểm tra tồn kho đồng bộ qua RestClient trước khi lưu đơn
        try {
            for (Map.Entry<Long, Integer> entry : requestedQtyByProduct.entrySet()) {
                Long productId = entry.getKey();
                Integer neededQty = entry.getValue();
                InventoryResponse stock = inventoryClient.getByProductId(productId);
                int available = stock != null && stock.quantity() != null ? stock.quantity() : 0;

                // Nếu Inventory Service đang bật và số lượng tồn không đủ -> chặn đơn ngay (HTTP 400)
                if (available < neededQty) {
                    throw new InsufficientStockException(
                            "Sản phẩm '" + productNames.get(productId)
                                    + "' không đủ tồn kho (còn " + available + ", cần " + neededQty + ")"
                    );
                }
            }
        } catch (ResourceAccessException ex) {
            // Nếu Inventory Service đang tạm ngừng (Test 2), vẫn cho lưu đơn và đẩy message vào Queue chờ xử lý sau
            System.err.println("[OrderService] Inventory Service tạm ngừng - bỏ qua kiểm tra đồng bộ, đẩy message vào RabbitMQ chờ xử lý.");
        }

        // Bước 3: Kiểm tra & quy đổi điểm thưởng đồng bộ qua Customer Service (8084) nếu khách có đổi điểm
        Long customerId = request.customerId();
        int usedPoints = request.usedPoints() != null ? request.usedPoints() : 0;
        BigDecimal discount = request.discountAmount() != null ? request.discountAmount() : BigDecimal.ZERO;

        if (usedPoints > 0) {
            try {
                CustomerRedeemPreview preview = customerClient.previewRedeem(customerId, request.customerPhone(), usedPoints);
                if (preview != null) {
                    customerId = preview.customerId();
                    discount = discount.add(preview.discountAmount());
                }
            } catch (ResourceAccessException ex) {
                System.err.println("[OrderService] Customer Service tạm ngừng - bỏ qua đổi điểm tự động.");
                usedPoints = 0;
            }
        }

        if (discount.compareTo(subtotalAmount) > 0) {
            discount = subtotalAmount;
        }
        BigDecimal finalAmount = subtotalAmount.subtract(discount);
        BigDecimal paidAmount = request.paidAmount() != null ? request.paidAmount() : finalAmount;
        if (paidAmount.compareTo(finalAmount) > 0) {
            paidAmount = finalAmount;
        }

        order.setCustomerId(customerId);
        order.setUsedPoints(usedPoints);
        order.setDiscountAmount(discount);
        order.setFinalAmount(finalAmount);
        order.setPaidAmount(paidAmount);
        order.setTotalAmount(finalAmount);
        order.setStatus("POS".equals(channel) && paidAmount.compareTo(finalAmount) >= 0 ? "COMPLETED" : "PENDING");

        // Bước 4: Lưu đơn hàng xuống database SQL Server để lấy orderId
        Order saved = repository.save(order);

        // Bước 5a: Gửi yêu cầu trừ tồn kho bất đồng bộ sang RabbitMQ (Exchange "order.exchange", Routing Key "inventory.deduct")
        List<OrderStockMessage.OrderStockItem> stockItems = requestedQtyByProduct.entrySet().stream()
                .map(entry -> new OrderStockMessage.OrderStockItem(entry.getKey(), entry.getValue()))
                .toList();
        inventoryProducer.sendDeductStockMessage(
                new OrderStockMessage(saved.getId(), saved.getCustomerName(), stockItems)
        );

        // Bước 5b & 5c: Gửi sự kiện tích điểm (Customer) & thanh toán/công nợ (Payment & Debt) qua RabbitMQ
        orderEventProducer.sendCustomerPoints(new CustomerPointsMessage(
                saved.getId(),
                saved.getCustomerId(),
                saved.getCustomerName(),
                saved.getCustomerPhone(),
                finalAmount,
                usedPoints
        ));
        orderEventProducer.sendOrderPayment(new OrderPaymentMessage(
                saved.getId(),
                saved.getCustomerId(),
                saved.getCustomerName(),
                saved.getCustomerPhone(),
                finalAmount,
                paidAmount,
                saved.getPaymentMethod(),
                saved.getNotes()
        ));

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

        BigDecimal total = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        BigDecimal discount = order.getDiscountAmount() != null ? order.getDiscountAmount() : BigDecimal.ZERO;
        BigDecimal finalAmt = order.getFinalAmount() != null ? order.getFinalAmount() : total;
        BigDecimal paidAmt = order.getPaidAmount() != null ? order.getPaidAmount() : finalAmt;

        return new OrderResponse(
                order.getId(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getShippingAddress(),
                order.getPaymentMethod(),
                total,
                order.getStatus(),
                order.getNotes(),
                order.getOrderDate(),
                itemResponses,
                order.getCustomerId(),
                order.getOrderChannel() != null ? order.getOrderChannel() : "ONLINE",
                order.getUsedPoints() != null ? order.getUsedPoints() : 0,
                discount,
                finalAmt,
                paidAmt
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
