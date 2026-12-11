package com.example.payment_debt_service.repository;

import com.example.payment_debt_service.entity.SupplierDebt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierDebtRepository extends JpaRepository<SupplierDebt, Long> {
    List<SupplierDebt> findAllByOrderByIdDesc();
    List<SupplierDebt> findBySupplierIdOrderByIdDesc(Long supplierId);
    List<SupplierDebt> findByStatusOrderByIdDesc(String status);
    boolean existsByImportReceiptId(Long importReceiptId);
}
