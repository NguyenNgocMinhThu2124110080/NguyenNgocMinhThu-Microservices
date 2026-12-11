package com.example.customer_service.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "point_rules")
public class PointRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Số tiền chi tiêu cho mỗi đơn vị điểm (mặc định 10.000đ = 1 điểm)
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal earnUnitAmount = BigDecimal.valueOf(10000);

    @Column(nullable = false)
    private Integer earnPointsPerUnit = 1;

    // Giá trị giảm giá khi đổi 1 điểm (mặc định 1 điểm = 1.000đ)
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal redeemValuePerPoint = BigDecimal.valueOf(1000);

    @Column(nullable = false)
    private Integer minRedeemPoints = 1;

    @Column(nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public PointRule() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public BigDecimal getEarnUnitAmount() { return earnUnitAmount; }
    public void setEarnUnitAmount(BigDecimal earnUnitAmount) { this.earnUnitAmount = earnUnitAmount; }
    public Integer getEarnPointsPerUnit() { return earnPointsPerUnit; }
    public void setEarnPointsPerUnit(Integer earnPointsPerUnit) { this.earnPointsPerUnit = earnPointsPerUnit; }
    public BigDecimal getRedeemValuePerPoint() { return redeemValuePerPoint; }
    public void setRedeemValuePerPoint(BigDecimal redeemValuePerPoint) { this.redeemValuePerPoint = redeemValuePerPoint; }
    public Integer getMinRedeemPoints() { return minRedeemPoints; }
    public void setMinRedeemPoints(Integer minRedeemPoints) { this.minRedeemPoints = minRedeemPoints; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
