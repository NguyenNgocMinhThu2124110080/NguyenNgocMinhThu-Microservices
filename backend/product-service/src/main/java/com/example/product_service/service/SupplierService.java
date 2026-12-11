package com.example.product_service.service;

import com.example.product_service.dto.SupplierRequest;
import com.example.product_service.dto.SupplierResponse;
import com.example.product_service.entity.Supplier;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.SupplierRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Xử lý nghiệp vụ CRUD Nhà cung cấp.
 */
@Service
public class SupplierService {

    private final SupplierRepository repository;

    public SupplierService(SupplierRepository repository) {
        this.repository = repository;
    }

    public List<SupplierResponse> getAll(String search, Boolean activeOnly) {
        List<Supplier> list;
        if (search != null && !search.isBlank()) {
            String kw = search.trim();
            list = repository.findByNameContainingIgnoreCaseOrCodeContainingIgnoreCase(kw, kw);
        } else if (Boolean.TRUE.equals(activeOnly)) {
            list = repository.findByActiveTrueOrderByIdAsc();
        } else {
            list = repository.findAll();
        }
        return list.stream().map(this::toResponse).toList();
    }

    public SupplierResponse getById(Long id) {
        Supplier supplier = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp: " + id));
        return toResponse(supplier);
    }

    public SupplierResponse create(SupplierRequest request) {
        String code = request.code().trim().toUpperCase();
        if (repository.existsByCodeIgnoreCase(code)) {
            throw new IllegalArgumentException("Mã nhà cung cấp '" + code + "' đã tồn tại");
        }
        Supplier supplier = new Supplier();
        applyFields(supplier, code, request);
        return toResponse(repository.save(supplier));
    }

    public SupplierResponse update(Long id, SupplierRequest request) {
        Supplier existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp: " + id));
        String code = request.code().trim().toUpperCase();
        if (!existing.getCode().equalsIgnoreCase(code) && repository.existsByCodeIgnoreCase(code)) {
            throw new IllegalArgumentException("Mã nhà cung cấp '" + code + "' đã tồn tại");
        }
        applyFields(existing, code, request);
        return toResponse(repository.save(existing));
    }

    public SupplierResponse toggleActive(Long id) {
        Supplier existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp: " + id));
        existing.setActive(!Boolean.TRUE.equals(existing.getActive()));
        return toResponse(repository.save(existing));
    }

    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy nhà cung cấp: " + id);
        }
        repository.deleteById(id);
    }

    private void applyFields(Supplier target, String normalizedCode, SupplierRequest req) {
        target.setCode(normalizedCode);
        target.setName(req.name().trim());
        target.setPhone(req.phone() != null ? req.phone().trim() : null);
        target.setEmail(req.email() != null && !req.email().isBlank() ? req.email().trim() : null);
        target.setAddress(req.address() != null ? req.address().trim() : null);
        target.setSuppliedCategories(req.suppliedCategories() != null ? req.suppliedCategories().trim() : null);
        target.setActive(req.active() != null ? req.active() : true);
    }

    private SupplierResponse toResponse(Supplier s) {
        return new SupplierResponse(
                s.getId(),
                s.getCode(),
                s.getName(),
                s.getPhone(),
                s.getEmail(),
                s.getAddress(),
                s.getSuppliedCategories(),
                s.getActive()
        );
    }
}
