package com.example.product_service.service;

import com.example.product_service.dto.ProductRequest;
import com.example.product_service.dto.ProductResponse;
import com.example.product_service.entity.Brand;
import com.example.product_service.entity.Category;
import com.example.product_service.entity.Product;
import com.example.product_service.entity.Supplier;
import com.example.product_service.exception.ResourceNotFoundException;
import com.example.product_service.repository.BrandRepository;
import com.example.product_service.repository.CategoryRepository;
import com.example.product_service.repository.ProductRepository;
import com.example.product_service.repository.SupplierRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class ProductService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("id", "name", "price", "quantity");

    private final ProductRepository repository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final SupplierRepository supplierRepository;

    public ProductService(ProductRepository repository,
                          CategoryRepository categoryRepository,
                          BrandRepository brandRepository,
                          SupplierRepository supplierRepository) {
        this.repository = repository;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.supplierRepository = supplierRepository;
    }

    private ProductResponse toResponse(Product product) {
        List<String> gallery = product.getImageUrls() != null && !product.getImageUrls().isEmpty()
                ? List.copyOf(product.getImageUrls())
                : (product.getImageUrl() != null && !product.getImageUrl().isBlank()
                    ? List.of(product.getImageUrl())
                    : List.of());

        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getPrice(),
                product.getQuantity(),
                product.getDescription(),
                product.getImageUrl(),
                gallery,
                product.getStatus(),
                product.getCategory() != null ? product.getCategory().getId() : null,
                product.getCategory() != null ? product.getCategory().getName() : null,
                product.getBrand() != null ? product.getBrand().getId() : null,
                product.getBrand() != null ? product.getBrand().getName() : null,
                product.getSku(),
                product.getImportPrice(),
                product.getSupplier() != null ? product.getSupplier().getId() : null,
                product.getSupplier() != null ? product.getSupplier().getName() : null
        );
    }

    public List<ProductResponse> getAll() {
        return repository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ProductResponse getById(Long id) {
        Product product = repository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Không tìm thấy sản phẩm: " + id
                        )
                );
        return toResponse(product);
    }

    public List<ProductResponse> getByCategory(Long categoryId) {
        return repository.findByCategoryId(categoryId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<ProductResponse> getByBrand(Long brandId) {
        return repository.findByBrandId(brandId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<ProductResponse> searchByName(String keyword) {
        return repository.findByNameContainingIgnoreCase(keyword)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<ProductResponse> searchFiltered(Long categoryId, Long brandId, String search) {
        String keyword = (search != null && !search.isBlank()) ? search.trim() : null;
        return repository.findFiltered(categoryId, brandId, keyword, Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public Page<ProductResponse> getPage(
            int page,
            int size,
            String sortBy,
            String sortDir,
            Long categoryId,
            Long brandId,
            String search) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String field = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "id";
        Sort.Direction direction = "desc".equalsIgnoreCase(sortDir) ? Sort.Direction.DESC : Sort.Direction.ASC;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, field));
        String keyword = (search != null && !search.isBlank()) ? search.trim() : null;
        return repository.findFilteredPage(categoryId, brandId, keyword, pageable).map(this::toResponse);
    }

    public ProductResponse create(ProductRequest request) {
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Không tìm thấy loại sản phẩm: " + request.categoryId()
                        )
                );
        Brand brand = brandRepository.findById(request.brandId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Không tìm thấy thương hiệu: " + request.brandId()
                        )
                );

        Product product = new Product();
        product.setName(request.name());
        product.setPrice(request.price());
        product.setQuantity(request.quantity());
        product.setDescription(request.description());
        applyImages(product, request.imageUrl(), request.imageUrls());
        product.setStatus(request.status() != null ? request.status() : true);
        product.setCategory(category);
        product.setBrand(brand);
        product.setSku(request.sku() != null && !request.sku().isBlank() ? request.sku().trim() : null);
        product.setImportPrice(request.importPrice());
        product.setSupplier(resolveSupplier(request.supplierId()));

        return toResponse(repository.save(product));
    }

    public ProductResponse update(Long id, ProductRequest request) {
        Product existing = repository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Không tìm thấy sản phẩm: " + id
                        )
                );
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Không tìm thấy loại sản phẩm: " + request.categoryId()
                        )
                );
        Brand brand = brandRepository.findById(request.brandId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Không tìm thấy thương hiệu: " + request.brandId()
                        )
                );

        existing.setName(request.name());
        existing.setPrice(request.price());
        existing.setQuantity(request.quantity());
        existing.setDescription(request.description());
        applyImages(existing, request.imageUrl(), request.imageUrls());
        if (request.status() != null) {
            existing.setStatus(request.status());
        }
        existing.setCategory(category);
        existing.setBrand(brand);
        existing.setSku(request.sku() != null && !request.sku().isBlank() ? request.sku().trim() : null);
        existing.setImportPrice(request.importPrice());
        existing.setSupplier(resolveSupplier(request.supplierId()));

        return toResponse(repository.save(existing));
    }

    private void applyImages(Product product, String rawCoverUrl, List<String> rawImageUrls) {
        LinkedHashSet<String> ordered = new LinkedHashSet<>();
        String cover = (rawCoverUrl != null && !rawCoverUrl.isBlank()) ? rawCoverUrl.trim() : null;
        if (cover != null) {
            ordered.add(cover);
        }
        if (rawImageUrls != null) {
            for (String url : rawImageUrls) {
                if (url != null && !url.isBlank()) {
                    ordered.add(url.trim());
                }
            }
        }
        List<String> finalList = new ArrayList<>(ordered);
        if (cover == null && !finalList.isEmpty()) {
            cover = finalList.get(0);
        }
        product.setImageUrl(cover);
        product.setImageUrls(finalList);
    }

    private Supplier resolveSupplier(Long supplierId) {
        if (supplierId == null) {
            return null;
        }
        return supplierRepository.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà cung cấp: " + supplierId));
    }

    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException(
                    "Không tìm thấy sản phẩm: " + id
            );
        }
        repository.deleteById(id);
    }
}
