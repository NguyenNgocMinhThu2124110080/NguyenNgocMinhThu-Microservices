package com.example.employee_service.repository;

import com.example.employee_service.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findAllByOrderByWorkDateDescIdDesc();
    List<Attendance> findByEmployeeIdOrderByWorkDateDescIdDesc(Long employeeId);
    Optional<Attendance> findFirstByEmployeeIdAndWorkDateAndStatusOrderByIdDesc(
            Long employeeId, LocalDate workDate, String status);
    List<Attendance> findByEmployeeIdAndWorkDateBetween(Long employeeId, LocalDate start, LocalDate end);
}
