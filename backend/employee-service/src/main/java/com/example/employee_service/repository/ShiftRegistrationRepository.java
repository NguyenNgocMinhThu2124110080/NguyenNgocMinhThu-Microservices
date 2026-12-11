package com.example.employee_service.repository;

import com.example.employee_service.entity.ShiftRegistration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface ShiftRegistrationRepository extends JpaRepository<ShiftRegistration, Long> {
    List<ShiftRegistration> findAllByOrderByWorkDateDescIdDesc();
    List<ShiftRegistration> findByEmployeeIdOrderByWorkDateDescIdDesc(Long employeeId);
    List<ShiftRegistration> findByStatusOrderByWorkDateAsc(String status);
    boolean existsByEmployeeIdAndShiftIdAndWorkDateAndStatusIn(
            Long employeeId, Long shiftId, LocalDate workDate, List<String> statuses);
}
