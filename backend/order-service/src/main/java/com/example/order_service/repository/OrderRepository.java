package com.example.order_service.repository;

import com.example.order_service.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByStatus(String status);
    List<Order> findByCustomerPhone(String customerPhone);

    @Query("""
            SELECT o FROM Order o
            WHERE (:status IS NULL OR UPPER(o.status) = UPPER(:status))
              AND (:phone IS NULL OR o.customerPhone = :phone)
              AND (:search IS NULL
                   OR LOWER(o.customerName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(o.customerPhone) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    List<Order> findFiltered(
            @Param("status") String status,
            @Param("phone") String phone,
            @Param("search") String search,
            Sort sort
    );

    @Query("""
            SELECT o FROM Order o
            WHERE (:status IS NULL OR UPPER(o.status) = UPPER(:status))
              AND (:phone IS NULL OR o.customerPhone = :phone)
              AND (:search IS NULL
                   OR LOWER(o.customerName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(o.customerPhone) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Order> findFilteredPage(
            @Param("status") String status,
            @Param("phone") String phone,
            @Param("search") String search,
            Pageable pageable
    );
}
