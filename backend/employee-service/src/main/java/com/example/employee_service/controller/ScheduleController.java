package com.example.employee_service.controller;

import com.example.employee_service.dto.*;
import com.example.employee_service.service.WorkShiftAndScheduleService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ScheduleController {

    private final WorkShiftAndScheduleService service;

    public ScheduleController(WorkShiftAndScheduleService service) {
        this.service = service;
    }

    @GetMapping("/shifts")
    public List<WorkShiftResponse> getShifts() {
        return service.getAllShifts();
    }

    @PostMapping("/shifts")
    public ResponseEntity<WorkShiftResponse> createShift(@Valid @RequestBody WorkShiftRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createShift(request));
    }

    @PutMapping("/shifts/{id}")
    public WorkShiftResponse updateShift(@PathVariable Long id, @Valid @RequestBody WorkShiftRequest request) {
        return service.updateShift(id, request);
    }

    @DeleteMapping("/shifts/{id}")
    public ResponseEntity<Void> deleteShift(@PathVariable Long id) {
        service.deleteShift(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/shift-registrations")
    public List<ShiftRegistrationResponse> getRegistrations(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) String status) {
        return service.getRegistrations(employeeId, status);
    }

    @PostMapping("/shift-registrations")
    public ResponseEntity<ShiftRegistrationResponse> registerShift(
            @Valid @RequestBody ShiftRegistrationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.registerShift(request));
    }

    @PatchMapping("/shift-registrations/{id}/review")
    public ShiftRegistrationResponse reviewRegistration(
            @PathVariable Long id,
            @Valid @RequestBody ApprovalRequest request) {
        return service.reviewRegistration(id, request);
    }

    @GetMapping("/staff-requests")
    public List<StaffRequestResponse> getStaffRequests(@RequestParam(required = false) Long employeeId) {
        return service.getStaffRequests(employeeId);
    }

    @PostMapping("/staff-requests")
    public ResponseEntity<StaffRequestResponse> createStaffRequest(@Valid @RequestBody StaffRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createStaffRequest(request));
    }

    @PatchMapping("/staff-requests/{id}/review")
    public StaffRequestResponse reviewStaffRequest(
            @PathVariable Long id,
            @Valid @RequestBody ApprovalRequest request) {
        return service.reviewStaffRequest(id, request);
    }
}
