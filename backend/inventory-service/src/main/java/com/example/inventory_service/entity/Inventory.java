package com.example.inventory_service.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Entity ánh xạ bảng "inventories" trong MySQL (inventory_db),
 * lưu số lượng tồn kho hiện tại của từng sản phẩm.
 */
@Entity
@Table(name = "inventories")
public class Inventory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Mã sản phẩm bên Product Service (mỗi sản phẩm chỉ có 1 dòng tồn kho)
    @Column(nullable = false, unique = true)
    private Long productId;

    @Column(length = 150)
    private String productName;

    // Số lượng hàng hiện có trong kho
    @Column(nullable = false)
    private Integer quantity = 0;

    // Ngưỡng cảnh báo sắp hết hàng (quantity <= minThreshold => lowStock = true)
    @Column(nullable = false)
    private Integer minThreshold = 10;

    @Column(nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public Inventory() {}

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getProductId() {
        return productId;
    }

    public void setProductId(Long productId) {
        this.productId = productId;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public Integer getMinThreshold() {
        return minThreshold;
    }

    public void setMinThreshold(Integer minThreshold) {
        this.minThreshold = minThreshold;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
