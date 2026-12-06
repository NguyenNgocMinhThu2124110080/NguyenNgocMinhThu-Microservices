package com.example.inventory_service.repository;

import com.example.inventory_service.entity.StockTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StockTransactionRepository extends JpaRepository<StockTransaction, Long> {
    List<StockTransaction> findAllByOrderByIdDesc();
    List<StockTransaction> findByProductIdOrderByIdDesc(Long productId);
    boolean existsByOrderIdAndProductIdAndType(Long orderId, Long productId, String type);
}
