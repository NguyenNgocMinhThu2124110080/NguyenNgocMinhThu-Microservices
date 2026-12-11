package com.example.employee_service.service;

import com.example.employee_service.dto.EmployeeRequest;
import com.example.employee_service.dto.EmployeeResponse;
import com.example.employee_service.entity.Employee;
import com.example.employee_service.exception.ResourceNotFoundException;
import com.example.employee_service.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class EmployeeService {

    private final EmployeeRepository repository;

    public EmployeeService(EmployeeRepository repository) {
        this.repository = repository;
    }

    public List<EmployeeResponse> getAll(String search) {
        List<Employee> list = (search != null && !search.isBlank())
                ? repository.findByFullNameContainingIgnoreCaseOrPhoneContainingIgnoreCase(search.trim(), search.trim())
                : repository.findAll();
        return list.stream().map(this::toResponse).toList();
    }

    public EmployeeResponse getById(Long id) {
        return toResponse(findEntity(id));
    }

    public EmployeeResponse getByPhone(String phone) {
        Employee emp = repository.findByPhone(phone.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên SĐT: " + phone));
        return toResponse(emp);
    }

    @Transactional
    public EmployeeResponse create(EmployeeRequest request) {
        String code = request.code().trim().toUpperCase();
        String phone = request.phone().trim();
        if (repository.existsByCodeIgnoreCase(code)) {
            throw new IllegalArgumentException("Mã nhân viên '" + code + "' đã tồn tại");
        }
        if (repository.existsByPhone(phone)) {
            throw new IllegalArgumentException("Số điện thoại '" + phone + "' đã được sử dụng");
        }
        Employee emp = new Employee();
        applyFields(emp, code, phone, request);
        return toResponse(repository.save(emp));
    }

    @Transactional
    public EmployeeResponse update(Long id, EmployeeRequest request) {
        Employee existing = findEntity(id);
        String code = request.code().trim().toUpperCase();
        String phone = request.phone().trim();
        if (!existing.getCode().equalsIgnoreCase(code) && repository.existsByCodeIgnoreCase(code)) {
            throw new IllegalArgumentException("Mã nhân viên '" + code + "' đã tồn tại");
        }
        if (!existing.getPhone().equals(phone) && repository.existsByPhone(phone)) {
            throw new IllegalArgumentException("Số điện thoại '" + phone + "' đã thuộc về nhân viên khác");
        }
        applyFields(existing, code, phone, request);
        return toResponse(repository.save(existing));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy nhân viên: " + id);
        }
        repository.deleteById(id);
    }

    public Employee findEntity(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhân viên: " + id));
    }

    private void applyFields(Employee target, String code, String phone, EmployeeRequest req) {
        target.setCode(code);
        target.setFullName(req.fullName().trim());
        target.setPhone(phone);
        target.setEmail(req.email() != null && !req.email().isBlank() ? req.email().trim() : null);
        target.setRole(req.role().trim().toUpperCase());
        target.setContractType(req.contractType().trim().toUpperCase());
        target.setHourlyRate(req.hourlyRate() != null ? req.hourlyRate() : BigDecimal.valueOf(30000));
        target.setMonthlySalary(req.monthlySalary() != null ? req.monthlySalary() : BigDecimal.ZERO);
        target.setActive(req.active() != null ? req.active() : true);
    }

    private EmployeeResponse toResponse(Employee e) {
        return new EmployeeResponse(
                e.getId(), e.getCode(), e.getFullName(), e.getPhone(), e.getEmail(),
                e.getRole(), e.getContractType(), e.getHourlyRate(), e.getMonthlySalary(),
                e.getActive(), e.getCreatedAt()
        );
    }
}
