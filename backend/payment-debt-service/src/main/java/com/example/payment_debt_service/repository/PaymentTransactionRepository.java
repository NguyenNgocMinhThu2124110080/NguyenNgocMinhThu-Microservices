package com.example.payment_debt_service.repository;

import com.example.payment_debt_service.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    List<PaymentTransaction> findAllByOrderByIdDesc();
    List<PaymentTransaction> findByCategoryOrderByIdDesc(String category);
    List<PaymentTransaction> findByStatusOrderByIdDesc(String status);
    boolean existsByReferenceIdAndCategory(Long referenceId, String category);
}
