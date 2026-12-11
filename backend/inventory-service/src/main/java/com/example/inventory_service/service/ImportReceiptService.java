package com.example.inventory_service.service;

import com.example.inventory_service.client.ProductClient;
import com.example.inventory_service.client.SupplierClient;
import com.example.inventory_service.dto.ImportPaymentMessage;
import com.example.inventory_service.dto.ImportReceiptRequest;
import com.example.inventory_service.dto.ImportReceiptResponse;
import com.example.inventory_service.dto.ProductSummary;
import com.example.inventory_service.dto.SupplierSummary;
import com.example.inventory_service.entity.ImportReceipt;
import com.example.inventory_service.entity.ImportReceiptItem;
import com.example.inventory_service.exception.ResourceNotFoundException;
import com.example.inventory_service.messaging.InventoryProducer;
import com.example.inventory_service.repository.ImportReceiptRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Nghiệp vụ lập Phiếu nhập hàng từ Nhà cung cấp:
 * - Lấy thông tin Nhà cung cấp & Sản phẩm qua RestClient (8081)
 * - Tính tổng tiền nhập, số tiền đã trả & còn nợ
 * - Cộng số lượng vào tồn kho và ghi lịch sử IMPORT
 * - Gửi message qua RabbitMQ sang Payment & Debt Service để ghi nhận chi tiền & công nợ NCC
 */
@Service
public class ImportReceiptService {

    private static final Logger log = LoggerFactory.getLogger(ImportReceiptService.class);
    private static final DateTimeFormatter CODE_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmssSSS");

    private final ImportReceiptRepository receiptRepository;
    private final InventoryService inventoryService;
    private final SupplierClient supplierClient;
    private final ProductClient productClient;
    private final InventoryProducer inventoryProducer;

    public ImportReceiptService(
            ImportReceiptRepository receiptRepository,
            InventoryService inventoryService,
            SupplierClient supplierClient,
            ProductClient productClient,
            InventoryProducer inventoryProducer) {
        this.receiptRepository = receiptRepository;
        this.inventoryService = inventoryService;
        this.supplierClient = supplierClient;
        this.productClient = productClient;
        this.inventoryProducer = inventoryProducer;
    }

    public List<ImportReceiptResponse> getAll(Long supplierId) {
        List<ImportReceipt> list = supplierId != null
                ? receiptRepository.findBySupplierIdOrderByIdDesc(supplierId)
                : receiptRepository.findAllByOrderByIdDesc();
        return list.stream().map(this::toResponse).toList();
    }

    public ImportReceiptResponse getById(Long id) {
        ImportReceipt receipt = receiptRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập: " + id));
        return toResponse(receipt);
    }

    @Transactional
    public ImportReceiptResponse create(ImportReceiptRequest request) {
        SupplierSummary supplier = supplierClient.getById(request.supplierId());
        if (supplier == null) {
            throw new ResourceNotFoundException("Không tìm thấy nhà cung cấp: " + request.supplierId());
        }
        if (Boolean.FALSE.equals(supplier.active())) {
            throw new IllegalArgumentException("Nhà cung cấp '" + supplier.name() + "' đã ngừng hợp tác");
        }

        ImportReceipt receipt = new ImportReceipt();
        receipt.setReceiptCode("PN-" + LocalDateTime.now().format(CODE_FMT));
        receipt.setSupplierId(supplier.id());
        receipt.setSupplierName(supplier.name());
        receipt.setPaymentMethod(
                request.paymentMethod() != null && !request.paymentMethod().isBlank()
                        ? request.paymentMethod().trim()
                        : "CASH"
        );
        receipt.setStatus("COMPLETED");
        receipt.setNote(request.note() != null ? request.note().trim() : null);
        receipt.setCreatedAt(LocalDateTime.now());

        BigDecimal total = BigDecimal.ZERO;
        for (ImportReceiptRequest.ImportItemRequest itemReq : request.items()) {
            ProductSummary product = productClient.getById(itemReq.productId());
            if (product == null) {
                throw new ResourceNotFoundException("Không tìm thấy sản phẩm: " + itemReq.productId());
            }

            BigDecimal subtotal = itemReq.unitPrice().multiply(BigDecimal.valueOf(itemReq.quantity()));
            total = total.add(subtotal);

            ImportReceiptItem item = new ImportReceiptItem();
            item.setProductId(product.id());
            item.setProductName(product.name());
            item.setQuantity(itemReq.quantity());
            item.setUnitPrice(itemReq.unitPrice());
            item.setSubtotal(subtotal);
            receipt.addItem(item);
        }

        BigDecimal paid = request.paidAmount() != null ? request.paidAmount() : BigDecimal.ZERO;
        if (paid.compareTo(total) > 0) {
            throw new IllegalArgumentException("Số tiền đã trả không được vượt quá tổng tiền phiếu nhập");
        }
        BigDecimal debt = total.subtract(paid);

        receipt.setTotalAmount(total);
        receipt.setPaidAmount(paid);
        receipt.setDebtAmount(debt);

        ImportReceipt saved = receiptRepository.save(receipt);

        // Tăng tồn kho và ghi lịch sử IMPORT cho từng sản phẩm trong phiếu
        for (ImportReceiptItem item : saved.getItems()) {
            inventoryService.addStockInternal(
                    item.getProductId(),
                    item.getQuantity(),
                    "Nhập theo phiếu " + saved.getReceiptCode() + " (" + saved.getSupplierName() + ")"
            );
        }

        // Đẩy message sang RabbitMQ để Payment & Debt Service tạo phiếu chi & công nợ NCC nếu còn nợ
        try {
            inventoryProducer.sendImportPaymentMessage(new ImportPaymentMessage(
                    saved.getId(),
                    saved.getReceiptCode(),
                    saved.getSupplierId(),
                    saved.getSupplierName(),
                    saved.getTotalAmount(),
                    saved.getPaidAmount(),
                    saved.getDebtAmount(),
                    saved.getPaymentMethod(),
                    saved.getNote()
            ));
        } catch (Exception ex) {
            log.error("Không gửi được message sang RabbitMQ cho phiếu nhập #{}: {}", saved.getReceiptCode(), ex.getMessage());
        }

        return toResponse(saved);
    }

    private ImportReceiptResponse toResponse(ImportReceipt r) {
        List<ImportReceiptResponse.ImportItemResponse> itemResponses = r.getItems().stream()
                .map(i -> new ImportReceiptResponse.ImportItemResponse(
                        i.getId(),
                        i.getProductId(),
                        i.getProductName(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getSubtotal()
                ))
                .toList();
        return new ImportReceiptResponse(
                r.getId(),
                r.getReceiptCode(),
                r.getSupplierId(),
                r.getSupplierName(),
                r.getTotalAmount(),
                r.getPaidAmount(),
                r.getDebtAmount(),
                r.getPaymentMethod(),
                r.getStatus(),
                r.getNote(),
                r.getCreatedAt(),
                itemResponses
        );
    }
}
