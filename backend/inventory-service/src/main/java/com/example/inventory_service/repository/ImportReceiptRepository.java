package com.example.inventory_service.repository;

import com.example.inventory_service.entity.ImportReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ImportReceiptRepository extends JpaRepository<ImportReceipt, Long> {
    List<ImportReceipt> findAllByOrderByIdDesc();
    List<ImportReceipt> findBySupplierIdOrderByIdDesc(Long supplierId);
}
