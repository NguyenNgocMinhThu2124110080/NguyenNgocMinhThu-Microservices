package com.example.employee_service.service;

import com.example.employee_service.dto.*;
import com.example.employee_service.entity.Attendance;
import com.example.employee_service.entity.Employee;
import com.example.employee_service.entity.Payroll;
import com.example.employee_service.entity.WorkShift;
import com.example.employee_service.exception.ResourceNotFoundException;
import com.example.employee_service.messaging.EmployeeProducer;
import com.example.employee_service.repository.AttendanceRepository;
import com.example.employee_service.repository.EmployeeRepository;
import com.example.employee_service.repository.PayrollRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

/**
 * Nghiệp vụ Chấm công (Check-in/Check-out, đi trễ, về sớm, tăng ca) & Tính bảng lương định kỳ.
 */
@Service
public class AttendanceAndPayrollService {

    private static final Logger log = LoggerFactory.getLogger(AttendanceAndPayrollService.class);

    private final AttendanceRepository attendanceRepository;
    private final PayrollRepository payrollRepository;
    private final EmployeeRepository employeeRepository;
    private final EmployeeService employeeService;
    private final WorkShiftAndScheduleService scheduleService;
    private final EmployeeProducer employeeProducer;

    public AttendanceAndPayrollService(
            AttendanceRepository attendanceRepository,
            PayrollRepository payrollRepository,
            EmployeeRepository employeeRepository,
            EmployeeService employeeService,
            WorkShiftAndScheduleService scheduleService,
            EmployeeProducer employeeProducer) {
        this.attendanceRepository = attendanceRepository;
        this.payrollRepository = payrollRepository;
        this.employeeRepository = employeeRepository;
        this.employeeService = employeeService;
        this.scheduleService = scheduleService;
        this.employeeProducer = employeeProducer;
    }

    // ---- Chấm công ----
    public List<AttendanceResponse> getAttendances(Long employeeId) {
        List<Attendance> list = employeeId != null
                ? attendanceRepository.findByEmployeeIdOrderByWorkDateDescIdDesc(employeeId)
                : attendanceRepository.findAllByOrderByWorkDateDescIdDesc();
        return list.stream().map(this::toAttendanceResponse).toList();
    }

    @Transactional
    public AttendanceResponse checkIn(AttendanceActionRequest request) {
        Employee emp = employeeService.findEntity(request.employeeId());
        LocalDate date = request.workDate() != null ? request.workDate() : LocalDate.now();
        LocalTime now = request.customTime() != null ? request.customTime() : LocalTime.now().withNano(0);

        if (attendanceRepository.findFirstByEmployeeIdAndWorkDateAndStatusOrderByIdDesc(
                emp.getId(), date, "WORKING").isPresent()) {
            throw new IllegalArgumentException("Nhân viên " + emp.getFullName() + " đã chấm công vào ca và chưa tan ca hôm nay");
        }

        WorkShift shift = request.shiftId() != null ? scheduleService.findShift(request.shiftId()) : null;
        int lateMinutes = 0;
        if (shift != null && now.isAfter(shift.getStartTime())) {
            lateMinutes = (int) Duration.between(shift.getStartTime(), now).toMinutes();
        }

        Attendance att = new Attendance();
        att.setEmployeeId(emp.getId());
        att.setEmployeeName(emp.getFullName());
        att.setWorkDate(date);
        att.setShiftId(shift != null ? shift.getId() : null);
        att.setShiftName(shift != null ? shift.getName() : "Ca linh hoạt");
        att.setCheckInTime(now);
        att.setLateMinutes(lateMinutes);
        att.setStatus("WORKING");
        att.setNote(request.note() != null ? request.note().trim() : null);
        return toAttendanceResponse(attendanceRepository.save(att));
    }

    @Transactional
    public AttendanceResponse checkOut(AttendanceActionRequest request) {
        Employee emp = employeeService.findEntity(request.employeeId());
        LocalDate date = request.workDate() != null ? request.workDate() : LocalDate.now();
        LocalTime now = request.customTime() != null ? request.customTime() : LocalTime.now().withNano(0);

        Attendance att = attendanceRepository.findFirstByEmployeeIdAndWorkDateAndStatusOrderByIdDesc(
                        emp.getId(), date, "WORKING")
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy lượt vào ca đang mở ngày " + date + " của " + emp.getFullName()));

        long totalMins = Math.max(0, Duration.between(att.getCheckInTime(), now).toMinutes());
        double workedHours = Math.round((totalMins / 60.0) * 100.0) / 100.0;

        int earlyLeaveMinutes = 0;
        double overtimeHours = 0.0;
        if (att.getShiftId() != null) {
            WorkShift shift = scheduleService.findShift(att.getShiftId());
            if (now.isBefore(shift.getEndTime())) {
                earlyLeaveMinutes = (int) Duration.between(now, shift.getEndTime()).toMinutes();
            } else if (now.isAfter(shift.getEndTime())) {
                long otMins = Duration.between(shift.getEndTime(), now).toMinutes();
                overtimeHours = Math.round((otMins / 60.0) * 100.0) / 100.0;
            }
        }

        att.setCheckOutTime(now);
        att.setEarlyLeaveMinutes(earlyLeaveMinutes);
        att.setOvertimeHours(overtimeHours);
        att.setWorkedHours(workedHours);
        att.setStatus("COMPLETED");
        if (request.note() != null && !request.note().isBlank()) {
            att.setNote(request.note().trim());
        }
        return toAttendanceResponse(attendanceRepository.save(att));
    }

    // ---- Bảng lương ----
    public List<PayrollResponse> getPayrolls(Long employeeId, String month) {
        List<Payroll> list;
        if (employeeId != null) {
            list = payrollRepository.findByEmployeeIdOrderByMonthDescIdDesc(employeeId);
        } else if (month != null && !month.isBlank()) {
            list = payrollRepository.findByMonthOrderByIdAsc(month.trim());
        } else {
            list = payrollRepository.findAllByOrderByMonthDescIdDesc();
        }
        return list.stream().map(this::toPayrollResponse).toList();
    }

    @Transactional
    public List<PayrollResponse> generateMonthlyPayrolls(PayrollGenerateRequest request) {
        YearMonth ym;
        try {
            ym = YearMonth.parse(request.month().trim());
        } catch (Exception ex) {
            throw new IllegalArgumentException("Định dạng tháng không hợp lệ, hãy dùng YYYY-MM (ví dụ 2026-12)");
        }
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();
        BigDecimal defaultAllowance = request.defaultAllowance() != null ? request.defaultAllowance() : BigDecimal.ZERO;

        List<Employee> employees = employeeRepository.findAll();
        List<PayrollResponse> result = new ArrayList<>();

        for (Employee emp : employees) {
            if (!Boolean.TRUE.equals(emp.getActive())) continue;

            Payroll existing = payrollRepository.findByEmployeeIdAndMonth(emp.getId(), ym.toString()).orElse(null);
            if (existing != null && "PAID".equals(existing.getStatus())) {
                result.add(toPayrollResponse(existing));
                continue;
            }

            List<Attendance> monthAtt = attendanceRepository.findByEmployeeIdAndWorkDateBetween(emp.getId(), start, end);
            double totalHours = monthAtt.stream().mapToDouble(a -> a.getWorkedHours() != null ? a.getWorkedHours() : 0.0).sum();
            double overtimeHours = monthAtt.stream().mapToDouble(a -> a.getOvertimeHours() != null ? a.getOvertimeHours() : 0.0).sum();
            totalHours = Math.round(totalHours * 100.0) / 100.0;
            overtimeHours = Math.round(overtimeHours * 100.0) / 100.0;

            BigDecimal basePay;
            BigDecimal otPay = emp.getHourlyRate()
                    .multiply(BigDecimal.valueOf(overtimeHours))
                    .multiply(BigDecimal.valueOf(1.5))
                    .setScale(0, RoundingMode.HALF_UP);

            if ("FULL_TIME".equalsIgnoreCase(emp.getContractType())) {
                basePay = emp.getMonthlySalary().add(otPay);
            } else {
                // Part-time: trả theo tổng số giờ làm * đơn giá giờ + hệ số tăng ca 0.5 phần trội
                BigDecimal regularPay = emp.getHourlyRate().multiply(BigDecimal.valueOf(totalHours)).setScale(0, RoundingMode.HALF_UP);
                BigDecimal extraOt = emp.getHourlyRate().multiply(BigDecimal.valueOf(overtimeHours * 0.5)).setScale(0, RoundingMode.HALF_UP);
                basePay = regularPay.add(extraOt);
            }

            Payroll p = existing != null ? existing : new Payroll();
            p.setEmployeeId(emp.getId());
            p.setEmployeeName(emp.getFullName());
            p.setContractType(emp.getContractType());
            p.setMonth(ym.toString());
            p.setTotalHours(totalHours);
            p.setOvertimeHours(overtimeHours);
            p.setBasePay(basePay);
            if (existing == null) {
                p.setAllowance(defaultAllowance);
                p.setBonus(BigDecimal.ZERO);
                p.setDeduction(BigDecimal.ZERO);
                p.setCreatedAt(LocalDateTime.now());
            }
            p.setNetSalary(computeNetSalary(p));
            p.setStatus("CONFIRMED");
            result.add(toPayrollResponse(payrollRepository.save(p)));
        }

        return result;
    }

    @Transactional
    public PayrollResponse updatePayrollAdjustments(Long id, PayrollUpdateRequest request) {
        Payroll p = payrollRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bảng lương: " + id));
        if ("PAID".equals(p.getStatus())) {
            throw new IllegalArgumentException("Bảng lương đã chi trả, không thể chỉnh sửa");
        }
        if (request.allowance() != null) p.setAllowance(request.allowance());
        if (request.bonus() != null) p.setBonus(request.bonus());
        if (request.deduction() != null) p.setDeduction(request.deduction());
        p.setNetSalary(computeNetSalary(p));
        return toPayrollResponse(payrollRepository.save(p));
    }

    @Transactional
    public PayrollResponse paySalary(Long id) {
        Payroll p = payrollRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bảng lương: " + id));
        if ("PAID".equals(p.getStatus())) {
            throw new IllegalArgumentException("Bảng lương tháng " + p.getMonth() + " của " + p.getEmployeeName() + " đã trả trước đó");
        }
        p.setStatus("PAID");
        Payroll saved = payrollRepository.save(p);

        try {
            employeeProducer.sendSalaryPayment(new SalaryPaymentMessage(
                    saved.getId(), saved.getEmployeeId(), saved.getEmployeeName(),
                    saved.getMonth(), saved.getNetSalary(),
                    "Chi trả lương tháng " + saved.getMonth()
            ));
        } catch (Exception ex) {
            log.error("Không gửi được message chi lương cho bảng lương #{}: {}", saved.getId(), ex.getMessage());
        }
        return toPayrollResponse(saved);
    }

    private BigDecimal computeNetSalary(Payroll p) {
        return p.getBasePay()
                .add(p.getAllowance())
                .add(p.getBonus())
                .subtract(p.getDeduction())
                .max(BigDecimal.ZERO);
    }

    private AttendanceResponse toAttendanceResponse(Attendance a) {
        return new AttendanceResponse(
                a.getId(), a.getEmployeeId(), a.getEmployeeName(), a.getWorkDate(),
                a.getShiftId(), a.getShiftName(), a.getCheckInTime(), a.getCheckOutTime(),
                a.getLateMinutes(), a.getEarlyLeaveMinutes(), a.getOvertimeHours(),
                a.getWorkedHours(), a.getStatus(), a.getNote()
        );
    }

    private PayrollResponse toPayrollResponse(Payroll p) {
        return new PayrollResponse(
                p.getId(), p.getEmployeeId(), p.getEmployeeName(), p.getContractType(),
                p.getMonth(), p.getTotalHours(), p.getOvertimeHours(), p.getBasePay(),
                p.getAllowance(), p.getBonus(), p.getDeduction(), p.getNetSalary(),
                p.getStatus(), p.getCreatedAt()
        );
    }
}
