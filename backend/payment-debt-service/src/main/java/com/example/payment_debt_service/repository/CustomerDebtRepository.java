package com.example.payment_debt_service.repository;

import com.example.payment_debt_service.entity.CustomerDebt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CustomerDebtRepository extends JpaRepository<CustomerDebt, Long> {
    List<CustomerDebt> findAllByOrderByIdDesc();
    List<CustomerDebt> findByCustomerPhoneOrderByIdDesc(String customerPhone);
    List<CustomerDebt> findByStatusOrderByIdDesc(String status);
    boolean existsByOrderId(Long orderId);
}
