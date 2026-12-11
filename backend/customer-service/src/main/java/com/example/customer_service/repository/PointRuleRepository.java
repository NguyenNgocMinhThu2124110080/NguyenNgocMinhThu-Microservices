package com.example.customer_service.repository;

import com.example.customer_service.entity.PointRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PointRuleRepository extends JpaRepository<PointRule, Long> {
}
