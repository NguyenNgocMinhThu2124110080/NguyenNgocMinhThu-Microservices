package com.example.product_service.repository;

import com.example.product_service.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByCategoryId(Long categoryId);
    List<Product> findByBrandId(Long brandId);
    List<Product> findByNameContainingIgnoreCase(String keyword);

    @Query("""
            SELECT p FROM Product p
            LEFT JOIN p.category c
            LEFT JOIN p.brand b
            WHERE (:categoryId IS NULL OR c.id = :categoryId)
              AND (:brandId IS NULL OR b.id = :brandId)
              AND (:search IS NULL
                   OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.sku, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    List<Product> findFiltered(
            @Param("categoryId") Long categoryId,
            @Param("brandId") Long brandId,
            @Param("search") String search,
            Sort sort
    );

    @Query("""
            SELECT p FROM Product p
            LEFT JOIN p.category c
            LEFT JOIN p.brand b
            WHERE (:categoryId IS NULL OR c.id = :categoryId)
              AND (:brandId IS NULL OR b.id = :brandId)
              AND (:search IS NULL
                   OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.sku, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Product> findFilteredPage(
            @Param("categoryId") Long categoryId,
            @Param("brandId") Long brandId,
            @Param("search") String search,
            Pageable pageable
    );
}
