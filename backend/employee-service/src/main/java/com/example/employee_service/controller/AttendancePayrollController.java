package com.example.employee_service.controller;

import com.example.employee_service.dto.*;
import com.example.employee_service.service.AttendanceAndPayrollService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class AttendancePayrollController {

    private final AttendanceAndPayrollService service;

    public AttendancePayrollController(AttendanceAndPayrollService service) {
        this.service = service;
    }

    @GetMapping("/attendances")
    public List<AttendanceResponse> getAttendances(@RequestParam(required = false) Long employeeId) {
        return service.getAttendances(employeeId);
    }

    @PostMapping("/attendances/check-in")
    public AttendanceResponse checkIn(@Valid @RequestBody AttendanceActionRequest request) {
        return service.checkIn(request);
    }

    @PostMapping("/attendances/check-out")
    public AttendanceResponse checkOut(@Valid @RequestBody AttendanceActionRequest request) {
        return service.checkOut(request);
    }

    @GetMapping("/payrolls")
    public List<PayrollResponse> getPayrolls(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) String month) {
        return service.getPayrolls(employeeId, month);
    }

    @PostMapping("/payrolls/generate")
    public List<PayrollResponse> generatePayrolls(@Valid @RequestBody PayrollGenerateRequest request) {
        return service.generateMonthlyPayrolls(request);
    }

    @PutMapping("/payrolls/{id}")
    public PayrollResponse updatePayroll(@PathVariable Long id, @Valid @RequestBody PayrollUpdateRequest request) {
        return service.updatePayrollAdjustments(id, request);
    }

    @PostMapping("/payrolls/{id}/pay")
    public PayrollResponse paySalary(@PathVariable Long id) {
        return service.paySalary(id);
    }
}
