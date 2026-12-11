package com.example.inventory_service.service;

import com.example.inventory_service.client.ProductClient;
import com.example.inventory_service.dto.InventoryRequest;
import com.example.inventory_service.dto.InventoryResponse;
import com.example.inventory_service.dto.OrderStockMessage;
import com.example.inventory_service.dto.ProductSummary;
import com.example.inventory_service.dto.StockAdjustRequest;
import com.example.inventory_service.dto.StockImportRequest;
import com.example.inventory_service.dto.StockTransactionResponse;
import com.example.inventory_service.entity.Inventory;
import com.example.inventory_service.entity.StockTransaction;
import com.example.inventory_service.exception.InsufficientStockException;
import com.example.inventory_service.exception.ResourceNotFoundException;
import com.example.inventory_service.repository.InventoryRepository;
import com.example.inventory_service.repository.StockTransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class InventoryService {

    private static final Logger log = LoggerFactory.getLogger(InventoryService.class);

    private final InventoryRepository inventoryRepository;
    private final StockTransactionRepository transactionRepository;
    private final ProductClient productClient;

    public InventoryService(
            InventoryRepository inventoryRepository,
            StockTransactionRepository transactionRepository,
            ProductClient productClient) {
        this.inventoryRepository = inventoryRepository;
        this.transactionRepository = transactionRepository;
        this.productClient = productClient;
    }

    public List<InventoryResponse> getAll(Boolean lowStockOnly) {
        return getAll(lowStockOnly, null);
    }

    public List<InventoryResponse> getAll(Boolean lowStockOnly, String search) {
        if (inventoryRepository.count() == 0) {
            trySyncFromProductService();
        }
        String keyword = (search != null && !search.isBlank()) ? search.trim().toLowerCase() : null;
        return inventoryRepository.findAllByOrderByProductIdAsc().stream()
                .map(this::toResponse)
                .filter(res -> !Boolean.TRUE.equals(lowStockOnly) || res.lowStock())
                .filter(res -> keyword == null || (res.productName() != null
                        && res.productName().toLowerCase().contains(keyword)))
                .toList();
    }

    public Map<String, Object> getStockAlerts() {
        List<InventoryResponse> lowItems = getAll(true, null);
        long outOfStockCount = lowItems.stream().filter(i -> i.quantity() <= 0).count();
        long lowStockCount = lowItems.stream().filter(i -> i.quantity() > 0).count();
        return Map.of(
                "outOfStockCount", outOfStockCount,
                "lowStockCount", lowStockCount,
                "totalAlertItems", lowItems.size(),
                "items", lowItems
        );
    }

    public InventoryResponse getById(Long id) {
        Inventory inventory = inventoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản ghi tồn kho: " + id));
        return toResponse(inventory);
    }

    @Transactional
    public InventoryResponse getByProductId(Long productId) {
        Inventory inventory = findOrSyncByProductId(productId);
        return toResponse(inventory);
    }

    @Transactional
    public InventoryResponse create(InventoryRequest request) {
        if (inventoryRepository.existsByProductId(request.productId())) {
            throw new IllegalArgumentException("Sản phẩm #" + request.productId() + " đã có bản ghi tồn kho");
        }
        Inventory inventory = new Inventory();
        inventory.setProductId(request.productId());
        inventory.setProductName(resolveProductName(request.productId(), request.productName()));
        inventory.setQuantity(request.quantity());
        inventory.setMinThreshold(request.minThreshold() != null ? request.minThreshold() : 10);
        inventory.setUpdatedAt(LocalDateTime.now());
        Inventory saved = inventoryRepository.save(inventory);
        recordTransaction(saved, null, "INIT", saved.getQuantity(), "Khởi tạo tồn kho");
        return toResponse(saved);
    }

    @Transactional
    public InventoryResponse update(Long id, InventoryRequest request) {
        Inventory existing = inventoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản ghi tồn kho: " + id));
        int delta = request.quantity() - existing.getQuantity();
        existing.setProductId(request.productId());
        existing.setProductName(resolveProductName(request.productId(), request.productName()));
        existing.setQuantity(request.quantity());
        if (request.minThreshold() != null) {
            existing.setMinThreshold(request.minThreshold());
        }
        existing.setUpdatedAt(LocalDateTime.now());
        Inventory saved = inventoryRepository.save(existing);
        if (delta != 0) {
            recordTransaction(saved, null, "ADJUST", delta, "Điều chỉnh tồn kho thủ công");
        }
        return toResponse(saved);
    }

    @Transactional
    public InventoryResponse importStock(StockImportRequest request) {
        String note = request.note() != null && !request.note().isBlank()
                ? request.note().trim()
                : "Nhập thêm hàng vào kho";
        Inventory saved = addStockInternal(request.productId(), request.quantity(), note);
        return toResponse(saved);
    }

    /**
     * Hàm dùng chung để cộng tồn kho và lưu lịch sử IMPORT (dùng cho cả nhập lẻ và Phiếu nhập).
     */
    @Transactional
    public Inventory addStockInternal(Long productId, int quantity, String note) {
        Inventory inventory = findOrSyncByProductId(productId);
        int current = inventory.getQuantity() != null ? inventory.getQuantity() : 0;
        inventory.setQuantity(current + quantity);
        inventory.setUpdatedAt(LocalDateTime.now());
        Inventory saved = inventoryRepository.save(inventory);
        recordTransaction(saved, null, "IMPORT", quantity, note);
        return saved;
    }

    /**
     * Kiểm kê / điều chỉnh số lượng tồn kho thực tế và ghi lịch sử ADJUST.
     */
    @Transactional
    public InventoryResponse adjustStock(StockAdjustRequest request) {
        Inventory inventory = findOrSyncByProductId(request.productId());
        int current = inventory.getQuantity() != null ? inventory.getQuantity() : 0;
        int delta = request.newQuantity() - current;
        inventory.setQuantity(request.newQuantity());
        inventory.setUpdatedAt(LocalDateTime.now());
        Inventory saved = inventoryRepository.save(inventory);
        if (delta != 0) {
            String note = request.note() != null && !request.note().isBlank()
                    ? request.note().trim()
                    : "Kiểm kê / điều chỉnh tồn kho";
            recordTransaction(saved, null, "ADJUST", delta, note);
        }
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        if (!inventoryRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy bản ghi tồn kho: " + id);
        }
        inventoryRepository.deleteById(id);
    }

    public List<StockTransactionResponse> getTransactions(Long productId) {
        List<StockTransaction> list = productId != null
                ? transactionRepository.findByProductIdOrderByIdDesc(productId)
                : transactionRepository.findAllByOrderByIdDesc();
        return list.stream().map(this::toTransactionResponse).toList();
    }

    @Transactional
    public int syncFromProductService() {
        List<ProductSummary> products = productClient.getAll();
        if (products == null) return 0;
        int synced = 0;
        for (ProductSummary p : products) {
            if (!inventoryRepository.existsByProductId(p.id())) {
                Inventory inv = new Inventory();
                inv.setProductId(p.id());
                inv.setProductName(p.name());
                inv.setQuantity(p.quantity() != null ? p.quantity() : 0);
                inv.setMinThreshold(10);
                inv.setUpdatedAt(LocalDateTime.now());
                Inventory saved = inventoryRepository.save(inv);
                recordTransaction(saved, null, "INIT", saved.getQuantity(), "Đồng bộ từ Product Service");
                synced++;
            }
        }
        return synced;
    }

    /**
     * Hàm xử lý trừ tồn kho bất đồng bộ khi nhận message từ RabbitMQ.
     * Mỗi bước đều kiểm tra dữ liệu hợp lệ trước khi thao tác DB.
     */
    @Transactional
    public void deductStockForOrder(OrderStockMessage message) {
        // Bước 1: Kiểm tra thông tin chung của message (chặn message rỗng hoặc thiếu orderId / items)
        if (message == null || message.orderId() == null) {
            throw new IllegalArgumentException("Thiếu mã đơn hàng (orderId)");
        }
        if (message.items() == null || message.items().isEmpty()) {
            throw new IllegalArgumentException("Danh sách sản phẩm xuất kho trống cho đơn #" + message.orderId());
        }

        for (OrderStockMessage.OrderStockItem item : message.items()) {
            // Bước 2: Kiểm tra từng sản phẩm trong đơn phải có productId và quantity > 0
            if (item == null || item.productId() == null) {
                throw new IllegalArgumentException("Thiếu productId trong đơn #" + message.orderId());
            }
            if (item.quantity() == null || item.quantity() <= 0) {
                throw new IllegalArgumentException(
                        "Số lượng xuất kho không hợp lệ (" + item.quantity() + ") cho sản phẩm #" + item.productId()
                );
            }

            // Bước 3: Chống trừ trùng lặp (Idempotency) - nếu đơn này & sản phẩm này đã ghi EXPORT rồi thì bỏ qua
            if (transactionRepository.existsByOrderIdAndProductIdAndType(
                    message.orderId(), item.productId(), "EXPORT")) {
                log.info("Bỏ qua đơn #{} sản phẩm #{} vì đã trừ kho trước đó",
                        message.orderId(), item.productId());
                continue;
            }

            // Bước 4: Tìm bản ghi tồn kho (nếu chưa có trong inventory_db thì tự đồng bộ từ Product Service)
            Inventory inventory = findOrSyncByProductId(item.productId());
            int currentQty = inventory.getQuantity() != null ? inventory.getQuantity() : 0;

            // Bước 5: Kiểm tra đủ hàng trong kho trước khi trừ (không để tồn kho bị âm)
            if (currentQty < item.quantity()) {
                throw new InsufficientStockException(
                        "Sản phẩm #" + item.productId() + " (" + inventory.getProductName()
                                + ") không đủ tồn kho (còn " + currentQty + ", cần " + item.quantity() + ")"
                );
            }

            // Bước 6: Cập nhật tồn kho mới và lưu lịch sử giao dịch EXPORT
            inventory.setQuantity(currentQty - item.quantity());
            inventory.setUpdatedAt(LocalDateTime.now());
            Inventory saved = inventoryRepository.save(inventory);
            recordTransaction(
                    saved,
                    message.orderId(),
                    "EXPORT",
                    -item.quantity(),
                    "Xuất kho cho đơn hàng #" + message.orderId()
            );
            log.info("Đã trừ {} sản phẩm [{}] cho đơn #{}, tồn mới: {}",
                    item.quantity(), saved.getProductName(), message.orderId(), saved.getQuantity());
        }
    }

    /**
     * Hoàn tồn kho khi đơn hàng bị hủy (chống trùng lặp message với type = RESTORE).
     */
    @Transactional
    public void restoreStockForOrder(OrderStockMessage message) {
        if (message == null || message.orderId() == null) {
            throw new IllegalArgumentException("Thiếu mã đơn hàng (orderId) trong message hoàn kho");
        }
        if (message.items() == null || message.items().isEmpty()) {
            throw new IllegalArgumentException("Danh sách sản phẩm hoàn kho trống cho đơn #" + message.orderId());
        }

        for (OrderStockMessage.OrderStockItem item : message.items()) {
            if (item == null || item.productId() == null || item.quantity() == null || item.quantity() <= 0) {
                throw new IllegalArgumentException("Thông tin sản phẩm hoàn kho không hợp lệ trong đơn #" + message.orderId());
            }

            if (transactionRepository.existsByOrderIdAndProductIdAndType(
                    message.orderId(), item.productId(), "RESTORE")) {
                log.info("Bỏ qua hoàn kho đơn #{} sản phẩm #{} vì đã hoàn kho trước đó",
                        message.orderId(), item.productId());
                continue;
            }

            Inventory inventory = findOrSyncByProductId(item.productId());
            int currentQty = inventory.getQuantity() != null ? inventory.getQuantity() : 0;
            inventory.setQuantity(currentQty + item.quantity());
            inventory.setUpdatedAt(LocalDateTime.now());
            Inventory saved = inventoryRepository.save(inventory);

            recordTransaction(
                    saved,
                    message.orderId(),
                    "RESTORE",
                    item.quantity(),
                    "Hoàn kho do hủy đơn hàng #" + message.orderId()
            );
            log.info("Đã hoàn {} sản phẩm [{}] cho đơn hủy #{}, tồn mới: {}",
                    item.quantity(), saved.getProductName(), message.orderId(), saved.getQuantity());
        }
    }

    /**
     * Tìm tồn kho theo productId; nếu bảng inventories chưa có sản phẩm này
     * sẽ gọi đồng bộ sang Product Service qua RestClient để khởi tạo tự động.
     */
    private Inventory findOrSyncByProductId(Long productId) {
        return inventoryRepository.findByProductId(productId)
                .orElseGet(() -> {
                    ProductSummary product = productClient.getById(productId);
                    if (product == null) {
                        throw new ResourceNotFoundException("Không tìm thấy sản phẩm #" + productId);
                    }
                    Inventory inv = new Inventory();
                    inv.setProductId(product.id());
                    inv.setProductName(product.name());
                    inv.setQuantity(product.quantity() != null ? product.quantity() : 0);
                    inv.setMinThreshold(10);
                    inv.setUpdatedAt(LocalDateTime.now());
                    Inventory saved = inventoryRepository.save(inv);
                    recordTransaction(saved, null, "INIT", saved.getQuantity(), "Khởi tạo từ Product Service");
                    return saved;
                });
    }

    private void trySyncFromProductService() {
        try {
            syncFromProductService();
        } catch (Exception ignored) {
            // Product Service có thể chưa chạy khi mở Inventory Service
        }
    }

    private String resolveProductName(Long productId, String fallbackName) {
        if (fallbackName != null && !fallbackName.isBlank()) {
            return fallbackName.trim();
        }
        try {
            ProductSummary p = productClient.getById(productId);
            return p != null ? p.name() : null;
        } catch (Exception ignored) {
            return null;
        }
    }

    private void recordTransaction(
            Inventory inventory,
            Long orderId,
            String type,
            int quantityChange,
            String note) {
        StockTransaction tx = new StockTransaction();
        tx.setProductId(inventory.getProductId());
        tx.setProductName(inventory.getProductName());
        tx.setOrderId(orderId);
        tx.setType(type);
        tx.setQuantityChange(quantityChange);
        tx.setRemainingQuantity(inventory.getQuantity());
        tx.setNote(note);
        tx.setCreatedAt(LocalDateTime.now());
        transactionRepository.save(tx);
    }

    private InventoryResponse toResponse(Inventory inv) {
        int qty = inv.getQuantity() != null ? inv.getQuantity() : 0;
        int threshold = inv.getMinThreshold() != null ? inv.getMinThreshold() : 10;
        return new InventoryResponse(
                inv.getId(),
                inv.getProductId(),
                inv.getProductName(),
                qty,
                threshold,
                qty <= threshold,
                inv.getUpdatedAt()
        );
    }

    private StockTransactionResponse toTransactionResponse(StockTransaction tx) {
        return new StockTransactionResponse(
                tx.getId(),
                tx.getProductId(),
                tx.getProductName(),
                tx.getOrderId(),
                tx.getType(),
                tx.getQuantityChange(),
                tx.getRemainingQuantity(),
                tx.getNote(),
                tx.getCreatedAt()
        );
    }
}
