package com.example.employee_service.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "staff_requests")
public class StaffRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long employeeId;

    @Column(nullable = false, length = 120)
    private String employeeName;

    // LEAVE (nghỉ phép) | SWAP (đổi ca) | OVERTIME (tăng ca)
    @Column(nullable = false, length = 20)
    private String type;

    @Column(nullable = false)
    private LocalDate workDate;

    private Long shiftId;

    @Column(length = 80)
    private String shiftName;

    @Column(length = 120)
    private String swapWithEmployeeName;

    @Column(nullable = false, length = 255)
    private String reason;

    // PENDING | APPROVED | REJECTED
    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @Column(length = 255)
    private String managerNote;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public StaffRequest() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getEmployeeId() { return employeeId; }
    public void setEmployeeId(Long employeeId) { this.employeeId = employeeId; }
    public String getEmployeeName() { return employeeName; }
    public void setEmployeeName(String employeeName) { this.employeeName = employeeName; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public LocalDate getWorkDate() { return workDate; }
    public void setWorkDate(LocalDate workDate) { this.workDate = workDate; }
    public Long getShiftId() { return shiftId; }
    public void setShiftId(Long shiftId) { this.shiftId = shiftId; }
    public String getShiftName() { return shiftName; }
    public void setShiftName(String shiftName) { this.shiftName = shiftName; }
    public String getSwapWithEmployeeName() { return swapWithEmployeeName; }
    public void setSwapWithEmployeeName(String swapWithEmployeeName) { this.swapWithEmployeeName = swapWithEmployeeName; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getManagerNote() { return managerNote; }
    public void setManagerNote(String managerNote) { this.managerNote = managerNote; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
