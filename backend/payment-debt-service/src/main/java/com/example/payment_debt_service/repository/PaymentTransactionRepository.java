package com.example.payment_debt_service.repository;

import com.example.payment_debt_service.entity.PaymentTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    List<PaymentTransaction> findAllByOrderByIdDesc();
    List<PaymentTransaction> findByCategoryOrderByIdDesc(String category);
    List<PaymentTransaction> findByStatusOrderByIdDesc(String status);
    List<PaymentTransaction> findByReferenceIdAndCategory(Long referenceId, String category);
    boolean existsByReferenceIdAndCategory(Long referenceId, String category);

    @Query("""
            SELECT p FROM PaymentTransaction p
            WHERE (:category IS NULL OR UPPER(p.category) = UPPER(:category))
              AND (:status IS NULL OR UPPER(p.status) = UPPER(:status))
              AND (:search IS NULL
                   OR LOWER(p.transactionCode) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.partnerName, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.partnerPhone, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    List<PaymentTransaction> findFiltered(
            @Param("category") String category,
            @Param("status") String status,
            @Param("search") String search,
            Sort sort
    );

    @Query("""
            SELECT p FROM PaymentTransaction p
            WHERE (:category IS NULL OR UPPER(p.category) = UPPER(:category))
              AND (:status IS NULL OR UPPER(p.status) = UPPER(:status))
              AND (:search IS NULL
                   OR LOWER(p.transactionCode) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.partnerName, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.partnerPhone, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<PaymentTransaction> findFilteredPage(
            @Param("category") String category,
            @Param("status") String status,
            @Param("search") String search,
            Pageable pageable
    );
}
