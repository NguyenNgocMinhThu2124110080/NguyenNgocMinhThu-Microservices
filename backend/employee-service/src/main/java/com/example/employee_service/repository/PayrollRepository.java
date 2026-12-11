package com.example.employee_service.repository;

import com.example.employee_service.entity.Payroll;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PayrollRepository extends JpaRepository<Payroll, Long> {
    List<Payroll> findAllByOrderByMonthDescIdDesc();
    List<Payroll> findByEmployeeIdOrderByMonthDescIdDesc(Long employeeId);
    List<Payroll> findByMonthOrderByIdAsc(String month);
    Optional<Payroll> findByEmployeeIdAndMonth(Long employeeId, String month);
}
