package com.example.customer_service.repository;

import com.example.customer_service.entity.PointTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PointTransactionRepository extends JpaRepository<PointTransaction, Long> {
    List<PointTransaction> findAllByOrderByIdDesc();
    List<PointTransaction> findByCustomerIdOrderByIdDesc(Long customerId);
    boolean existsByOrderIdAndCustomerIdAndType(Long orderId, Long customerId, String type);
    List<PointTransaction> findByOrderId(Long orderId);
}
