package com.example.employee_service.service;

import com.example.employee_service.dto.*;
import com.example.employee_service.entity.Employee;
import com.example.employee_service.entity.ShiftRegistration;
import com.example.employee_service.entity.StaffRequest;
import com.example.employee_service.entity.WorkShift;
import com.example.employee_service.exception.ResourceNotFoundException;
import com.example.employee_service.repository.ShiftRegistrationRepository;
import com.example.employee_service.repository.StaffRequestRepository;
import com.example.employee_service.repository.WorkShiftRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Nghiệp vụ Ca làm việc, Đăng ký/Duyệt lịch Part-time, Lịch làm chính thức và Đơn Đổi ca / Nghỉ phép.
 */
@Service
public class WorkShiftAndScheduleService {

    private final WorkShiftRepository shiftRepository;
    private final ShiftRegistrationRepository regRepository;
    private final StaffRequestRepository staffRequestRepository;
    private final EmployeeService employeeService;

    public WorkShiftAndScheduleService(
            WorkShiftRepository shiftRepository,
            ShiftRegistrationRepository regRepository,
            StaffRequestRepository staffRequestRepository,
            EmployeeService employeeService) {
        this.shiftRepository = shiftRepository;
        this.regRepository = regRepository;
        this.staffRequestRepository = staffRequestRepository;
        this.employeeService = employeeService;
    }

    // ---- Quản lý Ca làm (WorkShift) ----
    public List<WorkShiftResponse> getAllShifts() {
        return shiftRepository.findAll().stream().map(this::toShiftResponse).toList();
    }

    @Transactional
    public WorkShiftResponse createShift(WorkShiftRequest request) {
        WorkShift s = new WorkShift();
        s.setName(request.name().trim());
        s.setStartTime(request.startTime());
        s.setEndTime(request.endTime());
        s.setRequiredStaff(request.requiredStaff());
        s.setDescription(request.description() != null ? request.description().trim() : null);
        return toShiftResponse(shiftRepository.save(s));
    }

    @Transactional
    public WorkShiftResponse updateShift(Long id, WorkShiftRequest request) {
        WorkShift s = findShift(id);
        s.setName(request.name().trim());
        s.setStartTime(request.startTime());
        s.setEndTime(request.endTime());
        s.setRequiredStaff(request.requiredStaff());
        s.setDescription(request.description() != null ? request.description().trim() : null);
        return toShiftResponse(shiftRepository.save(s));
    }

    @Transactional
    public void deleteShift(Long id) {
        if (!shiftRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy ca làm: " + id);
        }
        shiftRepository.deleteById(id);
    }

    // ---- Đăng ký lịch làm Part-time & Duyệt lịch (ShiftRegistration) ----
    public List<ShiftRegistrationResponse> getRegistrations(Long employeeId, String status) {
        List<ShiftRegistration> list;
        if (employeeId != null) {
            list = regRepository.findByEmployeeIdOrderByWorkDateDescIdDesc(employeeId);
        } else if (status != null && !status.isBlank()) {
            list = regRepository.findByStatusOrderByWorkDateAsc(status.trim().toUpperCase());
        } else {
            list = regRepository.findAllByOrderByWorkDateDescIdDesc();
        }
        return list.stream().map(this::toRegResponse).toList();
    }

    @Transactional
    public ShiftRegistrationResponse registerShift(ShiftRegistrationRequest request) {
        Employee emp = employeeService.findEntity(request.employeeId());
        WorkShift shift = findShift(request.shiftId());

        if (regRepository.existsByEmployeeIdAndShiftIdAndWorkDateAndStatusIn(
                emp.getId(), shift.getId(), request.workDate(), List.of("PENDING", "APPROVED"))) {
            throw new IllegalArgumentException("Bạn đã đăng ký ca " + shift.getName() + " ngày " + request.workDate() + " rồi");
        }

        ShiftRegistration reg = new ShiftRegistration();
        reg.setEmployeeId(emp.getId());
        reg.setEmployeeName(emp.getFullName());
        reg.setShiftId(shift.getId());
        reg.setShiftName(shift.getName() + " (" + shift.getStartTime() + "-" + shift.getEndTime() + ")");
        reg.setWorkDate(request.workDate());
        reg.setStatus("PENDING");
        reg.setCreatedAt(LocalDateTime.now());
        return toRegResponse(regRepository.save(reg));
    }

    @Transactional
    public ShiftRegistrationResponse reviewRegistration(Long id, ApprovalRequest request) {
        ShiftRegistration reg = regRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đăng ký ca: " + id));
        String target = request.status().trim().toUpperCase();
        if (!List.of("APPROVED", "REJECTED", "CANCELLED").contains(target)) {
            throw new IllegalArgumentException("Trạng thái duyệt không hợp lệ: " + target);
        }
        if ("REJECTED".equals(target) && (request.note() == null || request.note().isBlank())) {
            throw new IllegalArgumentException("Vui lòng ghi rõ lý do từ chối lịch làm");
        }
        reg.setStatus(target);
        reg.setRejectReason(request.note() != null ? request.note().trim() : null);
        return toRegResponse(regRepository.save(reg));
    }

    // ---- Yêu cầu Đổi ca / Nghỉ phép / Tăng ca (StaffRequest) ----
    public List<StaffRequestResponse> getStaffRequests(Long employeeId) {
        List<StaffRequest> list = employeeId != null
                ? staffRequestRepository.findByEmployeeIdOrderByIdDesc(employeeId)
                : staffRequestRepository.findAllByOrderByIdDesc();
        return list.stream().map(this::toStaffReqResponse).toList();
    }

    @Transactional
    public StaffRequestResponse createStaffRequest(StaffRequestDto dto) {
        Employee emp = employeeService.findEntity(dto.employeeId());
        String shiftName = null;
        if (dto.shiftId() != null) {
            WorkShift shift = findShift(dto.shiftId());
            shiftName = shift.getName();
        }
        StaffRequest req = new StaffRequest();
        req.setEmployeeId(emp.getId());
        req.setEmployeeName(emp.getFullName());
        req.setType(dto.type().trim().toUpperCase());
        req.setWorkDate(dto.workDate());
        req.setShiftId(dto.shiftId());
        req.setShiftName(shiftName);
        req.setSwapWithEmployeeName(dto.swapWithEmployeeName() != null ? dto.swapWithEmployeeName().trim() : null);
        req.setReason(dto.reason().trim());
        req.setStatus("PENDING");
        req.setCreatedAt(LocalDateTime.now());
        return toStaffReqResponse(staffRequestRepository.save(req));
    }

    @Transactional
    public StaffRequestResponse reviewStaffRequest(Long id, ApprovalRequest request) {
        StaffRequest existing = staffRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu: " + id));
        String target = request.status().trim().toUpperCase();
        if (!List.of("APPROVED", "REJECTED").contains(target)) {
            throw new IllegalArgumentException("Trạng thái duyệt phải là APPROVED hoặc REJECTED");
        }
        existing.setStatus(target);
        existing.setManagerNote(request.note() != null ? request.note().trim() : null);
        return toStaffReqResponse(staffRequestRepository.save(existing));
    }

    public WorkShift findShift(Long id) {
        return shiftRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy ca làm: " + id));
    }

    private WorkShiftResponse toShiftResponse(WorkShift s) {
        return new WorkShiftResponse(s.getId(), s.getName(), s.getStartTime(), s.getEndTime(), s.getRequiredStaff(), s.getDescription());
    }

    private ShiftRegistrationResponse toRegResponse(ShiftRegistration r) {
        return new ShiftRegistrationResponse(
                r.getId(), r.getEmployeeId(), r.getEmployeeName(),
                r.getShiftId(), r.getShiftName(), r.getWorkDate(),
                r.getStatus(), r.getRejectReason(), r.getCreatedAt()
        );
    }

    private StaffRequestResponse toStaffReqResponse(StaffRequest s) {
        return new StaffRequestResponse(
                s.getId(), s.getEmployeeId(), s.getEmployeeName(), s.getType(),
                s.getWorkDate(), s.getShiftId(), s.getShiftName(),
                s.getSwapWithEmployeeName(), s.getReason(), s.getStatus(), s.getManagerNote(), s.getCreatedAt()
        );
    }
}
