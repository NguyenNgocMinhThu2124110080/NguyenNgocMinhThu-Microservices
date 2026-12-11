package com.example.employee_service.repository;

import com.example.employee_service.entity.StaffRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StaffRequestRepository extends JpaRepository<StaffRequest, Long> {
    List<StaffRequest> findAllByOrderByIdDesc();
    List<StaffRequest> findByEmployeeIdOrderByIdDesc(Long employeeId);
}
