package com.example.order_service.service;

import com.example.order_service.dto.OrderStatusRequest;
import com.example.order_service.dto.OrderUpdateRequest;
import com.example.order_service.exception.ResourceNotFoundException;

import com.example.order_service.client.CustomerClient;
import com.example.order_service.client.InventoryClient;
import com.example.order_service.client.ProductClient;
import com.example.order_service.dto.CustomerPointsMessage;
import com.example.order_service.dto.CustomerRedeemPreview;
import com.example.order_service.dto.EmailMessage;
import com.example.order_service.dto.InventoryResponse;
import com.example.order_service.dto.OrderCancelPaymentMessage;
import com.example.order_service.dto.OrderCancelPointsMessage;
import com.example.order_service.dto.OrderCompletePaymentMessage;
import com.example.order_service.dto.OrderItemRequest;
import com.example.order_service.dto.OrderPaymentMessage;
import com.example.order_service.dto.OrderRequest;
import com.example.order_service.dto.OrderResponse;
import com.example.order_service.dto.OrderStockMessage;
import com.example.order_service.dto.ProductResponse;
import com.example.order_service.entity.Order;
import com.example.order_service.entity.OrderItem;
import com.example.order_service.exception.InsufficientStockException;
import com.example.order_service.messaging.EmailProducer;
import com.example.order_service.messaging.InventoryProducer;
import com.example.order_service.messaging.OrderEventProducer;
import com.example.order_service.repository.OrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.ResourceAccessException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final Set<String> ALLOWED_STATUSES = Set.of(
            "PENDING", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"
    );
    private static final Map<String, Set<String>> ALLOWED_TRANSITIONS = Map.of(
            "PENDING", Set.of("CONFIRMED", "CANCELLED"),
            "CONFIRMED", Set.of("SHIPPING", "COMPLETED", "CANCELLED"),
            "SHIPPING", Set.of("COMPLETED", "CANCELLED")
    );

    private final OrderRepository repository;
    private final ProductClient productClient;
    private final InventoryClient inventoryClient;
    private final CustomerClient customerClient;
    private final InventoryProducer inventoryProducer;
    private final OrderEventProducer orderEventProducer;
    private final EmailProducer emailProducer;

    public OrderService(
            OrderRepository repository,
            ProductClient productClient,
            InventoryClient inventoryClient,
            CustomerClient customerClient,
            InventoryProducer inventoryProducer,
            OrderEventProducer orderEventProducer,
            EmailProducer emailProducer) {
        this.repository = repository;
        this.productClient = productClient;
        this.inventoryClient = inventoryClient;
        this.customerClient = customerClient;
        this.inventoryProducer = inventoryProducer;
        this.orderEventProducer = orderEventProducer;
        this.emailProducer = emailProducer;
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

    @Transactional(readOnly = true)
    public List<OrderResponse> searchFiltered(String status, String phone, String search) {
        String st = (status != null && !status.isBlank()) ? status.trim() : null;
        String ph = (phone != null && !phone.isBlank()) ? phone.trim() : null;
        String kw = (search != null && !search.isBlank()) ? search.trim() : null;
        return repository.findFiltered(st, ph, kw, Sort.by(Sort.Direction.DESC, "id"))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> getPage(int page, int size, String status, String phone, String search) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String st = (status != null && !status.isBlank()) ? status.trim() : null;
        String ph = (phone != null && !phone.isBlank()) ? phone.trim() : null;
        String kw = (search != null && !search.isBlank()) ? search.trim() : null;
        return repository.findFilteredPage(
                st, ph, kw, PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "id"))
        ).map(this::toResponse);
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
            if (product == null) {
                throw new ResourceNotFoundException("Không tìm thấy sản phẩm: " + item.productId());
            }
            if (Boolean.FALSE.equals(product.status())) {
                throw new IllegalArgumentException("Sản phẩm '" + product.name() + "' hiện đã ngừng kinh doanh");
            }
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
            // Nếu Inventory Service đang tạm ngừng, vẫn cho lưu đơn và đẩy message vào Queue chờ xử lý sau
            log.warn("Inventory Service tạm ngừng - bỏ qua kiểm tra đồng bộ, đẩy message vào RabbitMQ chờ xử lý.");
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
                log.warn("Customer Service tạm ngừng - bỏ qua đổi điểm tự động.");
                usedPoints = 0;
            }
        }

        if (discount.compareTo(subtotalAmount) > 0) {
            discount = subtotalAmount;
        }
        BigDecimal finalAmount = subtotalAmount.subtract(discount);
        boolean isOnlineCod = "ONLINE".equals(channel) && "COD".equalsIgnoreCase(paymentMethod);
        BigDecimal defaultPaid = isOnlineCod ? BigDecimal.ZERO : finalAmount;
        BigDecimal paidAmount = request.paidAmount() != null ? request.paidAmount() : defaultPaid;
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
                saved.getOrderChannel(),
                saved.getNotes()
        ));
        sendOrderEmail(
                saved,
                "Xác nhận đơn hàng #" + saved.getId(),
                "Đơn hàng #" + saved.getId() + " (" + channel + ") tổng tiền "
                        + finalAmount + " VND đã được tiếp nhận thành công."
        );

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
        String currentStatus = normalizeStatus(existing.getStatus());
        if ("COMPLETED".equals(currentStatus) || "CANCELLED".equals(currentStatus)) {
            throw new IllegalStateException("Đơn hàng đã hoàn thành hoặc đã hủy, không thể chỉnh sửa");
        }
        existing.setCustomerName(request.customerName().trim());
        existing.setCustomerPhone(request.customerPhone().trim());
        existing.setShippingAddress(request.shippingAddress().trim());
        if (request.paymentMethod() != null && !request.paymentMethod().isBlank()) {
            existing.setPaymentMethod(request.paymentMethod().trim());
        }
        if (request.notes() != null) {
            existing.setNotes(request.notes().trim());
        }
        if (request.status() != null && !request.status().isBlank()) {
            String target = normalizeStatus(request.status());
            validateTargetStatus(target);
            if (!target.equals(currentStatus)) {
                return applyValidatedStatusTransition(existing, currentStatus, target, request.notes());
            }
        }
        return toResponse(repository.save(existing));
    }

    @Transactional
    public OrderResponse updateStatus(Long id, OrderStatusRequest request) {
        Order existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + id));
        String currentStatus = normalizeStatus(existing.getStatus());
        String targetStatus = normalizeStatus(request.status());
        validateTargetStatus(targetStatus);

        if ("COMPLETED".equals(currentStatus) || "CANCELLED".equals(currentStatus)) {
            throw new IllegalStateException("Không thể thay đổi trạng thái của đơn hàng đã hoàn thành hoặc đã hủy");
        }
        if (targetStatus.equals(currentStatus)) {
            return toResponse(existing);
        }
        return applyValidatedStatusTransition(existing, currentStatus, targetStatus, null);
    }

    private OrderResponse applyValidatedStatusTransition(
            Order existing, String currentStatus, String targetStatus, String cancelReason) {
        validateStatusTransition(currentStatus, targetStatus);
        if ("CANCELLED".equals(targetStatus)) {
            repository.save(existing);
            return cancelOrder(existing.getId(), cancelReason);
        }
        existing.setStatus(targetStatus);
        if ("COMPLETED".equals(targetStatus)) {
            applyCompletionPaymentIfCod(existing);
        }
        Order saved = repository.save(existing);
        if ("COMPLETED".equals(targetStatus)) {
            handleOrderCompletedSideEffects(saved);
        }
        return toResponse(saved);
    }

    /**
     * Quy trình Hủy đơn hàng kết hợp kiểm tra trạng thái + RabbitMQ:
     * 1. Không cho phép hủy đơn đã COMPLETED hoặc đã CANCELLED trước đó.
     * 2. Cập nhật trạng thái đơn sang CANCELLED.
     * 3. Gửi message hoàn tồn kho sang Inventory Service (inventory.restore.queue).
     * 4. Gửi message hủy công nợ/giao dịch chờ sang Payment Service (payment.order.cancel.queue).
     * 5. Gửi message hoàn/thu hồi điểm thưởng sang Customer Service (customer.points.cancel.queue).
     * 6. Gửi thông báo hủy đơn vào email.queue.
     */
    @Transactional
    public OrderResponse cancelOrder(Long id, String reason) {
        Order existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + id));
        String currentStatus = normalizeStatus(existing.getStatus());
        if ("COMPLETED".equals(currentStatus)) {
            throw new IllegalStateException("Đơn hàng đã hoàn thành, không thể hủy");
        }
        if ("CANCELLED".equals(currentStatus)) {
            throw new IllegalStateException("Đơn hàng này đã được hủy trước đó");
        }

        existing.setStatus("CANCELLED");
        String cleanReason = (reason != null && !reason.isBlank()) ? reason.trim() : null;
        if (cleanReason != null) {
            String prevNotes = existing.getNotes() != null && !existing.getNotes().isBlank()
                    ? existing.getNotes() + " | "
                    : "";
            existing.setNotes(prevNotes + "Lý do hủy: " + cleanReason);
        }
        Order saved = repository.save(existing);

        List<OrderStockMessage.OrderStockItem> restoreItems = buildStockItemsFromOrder(saved);
        if (!restoreItems.isEmpty()) {
            inventoryProducer.sendRestoreStockMessage(
                    new OrderStockMessage(saved.getId(), saved.getCustomerName(), restoreItems)
            );
        }
        orderEventProducer.sendOrderCancelPayment(
                new OrderCancelPaymentMessage(saved.getId(), cleanReason)
        );
        orderEventProducer.sendOrderCancelPoints(
                new OrderCancelPointsMessage(
                        saved.getId(),
                        saved.getCustomerId(),
                        saved.getCustomerPhone(),
                        saved.getFinalAmount() != null ? saved.getFinalAmount() : saved.getTotalAmount()
                )
        );
        sendOrderEmail(
                saved,
                "Thông báo hủy đơn hàng #" + saved.getId(),
                "Đơn hàng #" + saved.getId() + " đã được hủy, hoàn tồn kho và cập nhật điểm thưởng."
        );
        log.info("Đã hủy đơn hàng #{} và phát sự kiện hoàn kho/công nợ/điểm qua RabbitMQ", saved.getId());
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        Order existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + id));
        if ("COMPLETED".equalsIgnoreCase(existing.getStatus())) {
            throw new IllegalStateException("Không được phép xóa đơn hàng đã hoàn thành");
        }
        repository.delete(existing);
    }

    private List<OrderStockMessage.OrderStockItem> buildStockItemsFromOrder(Order order) {
        Map<Long, Integer> qtyMap = new LinkedHashMap<>();
        if (order.getItems() != null) {
            for (OrderItem item : order.getItems()) {
                if (item.getProductId() != null && item.getQuantity() != null && item.getQuantity() > 0) {
                    qtyMap.merge(item.getProductId(), item.getQuantity(), Integer::sum);
                }
            }
        }
        return qtyMap.entrySet().stream()
                .map(entry -> new OrderStockMessage.OrderStockItem(entry.getKey(), entry.getValue()))
                .toList();
    }

    private void sendOrderEmail(Order order, String subject, String content) {
        try {
            emailProducer.sendMessage(new EmailMessage(
                    order.getCustomerPhone(),
                    order.getCustomerName(),
                    subject,
                    content
            ));
        } catch (Exception ex) {
            log.warn("Không gửi được thông báo đơn #{} tới email.queue: {}", order.getId(), ex.getMessage());
        }
    }

    private String normalizeStatus(String status) {
        return status != null ? status.trim().toUpperCase(Locale.ROOT) : "";
    }

    private void validateTargetStatus(String status) {
        if (!ALLOWED_STATUSES.contains(status)) {
            throw new IllegalArgumentException("Trạng thái đơn hàng không hợp lệ: " + status);
        }
    }

    private void validateStatusTransition(String currentStatus, String targetStatus) {
        Set<String> nextAllowed = ALLOWED_TRANSITIONS.getOrDefault(currentStatus, Set.of());
        if (!nextAllowed.contains(targetStatus)) {
            throw new IllegalStateException(
                    "Không thể chuyển trạng thái từ '" + currentStatus + "' sang '" + targetStatus
                            + "'. Bước hợp lệ tiếp theo: " + String.join(", ", nextAllowed)
            );
        }
    }

    private void applyCompletionPaymentIfCod(Order order) {
        String ch = order.getOrderChannel() != null ? order.getOrderChannel() : "ONLINE";
        if ("ONLINE".equalsIgnoreCase(ch) && "COD".equalsIgnoreCase(order.getPaymentMethod())) {
            BigDecimal due = order.getFinalAmount() != null ? order.getFinalAmount() : order.getTotalAmount();
            if (due != null) {
                order.setPaidAmount(due);
            }
        }
    }

    private void handleOrderCompletedSideEffects(Order saved) {
        if ("COD".equalsIgnoreCase(saved.getPaymentMethod())) {
            BigDecimal collected = saved.getFinalAmount() != null ? saved.getFinalAmount() : saved.getTotalAmount();
            orderEventProducer.sendOrderCompletePayment(
                    new OrderCompletePaymentMessage(saved.getId(), collected, saved.getPaymentMethod())
            );
        }
        sendOrderEmail(
                saved,
                "Đơn hàng #" + saved.getId() + " đã hoàn thành",
                "Cảm ơn quý khách " + saved.getCustomerName() + " đã mua sắm tại MITHORA MART."
        );
    }
}
