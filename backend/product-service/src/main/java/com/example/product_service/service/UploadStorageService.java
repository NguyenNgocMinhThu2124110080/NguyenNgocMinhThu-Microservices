package com.example.product_service.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * Lưu trữ và phục vụ file ảnh sản phẩm upload trực tiếp từ máy người dùng.
 */
@Service
public class UploadStorageService {

    private static final Map<String, String> ALLOWED_CONTENT_TYPES = Map.of(
            "image/jpeg", ".jpg",
            "image/jpg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp",
            "image/gif", ".gif"
    );

    private static final List<String> ALLOWED_EXTENSIONS = List.of(".jpg", ".jpeg", ".png", ".webp", ".gif");

    public Path resolveUploadRoot() {
        Path subProjectRoot = Path.of("backend", "product-service");
        if (Files.exists(subProjectRoot.resolve("pom.xml"))) {
            return subProjectRoot.resolve("uploads").toAbsolutePath().normalize();
        }
        return Path.of("uploads").toAbsolutePath().normalize();
    }

    public List<String> storeProductImages(MultipartFile[] files) {
        if (files == null || files.length == 0) {
            throw new IllegalArgumentException("Vui lòng chọn ít nhất 1 file ảnh");
        }

        Path productsDir = resolveUploadRoot().resolve("products");
        try {
            Files.createDirectories(productsDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Không thể tạo thư mục lưu ảnh", ex);
        }

        List<String> filenames = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) {
                continue;
            }
            String extension = resolveSafeExtension(file);
            String filename = UUID.randomUUID() + extension;
            Path target = productsDir.resolve(filename).normalize();
            try {
                Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
                filenames.add(filename);
            } catch (IOException ex) {
                throw new IllegalStateException("Không thể lưu file ảnh tải lên", ex);
            }
        }

        if (filenames.isEmpty()) {
            throw new IllegalArgumentException("Không có file ảnh hợp lệ nào được chọn");
        }
        return filenames;
    }

    private String resolveSafeExtension(MultipartFile file) {
        String contentType = file.getContentType() != null
                ? file.getContentType().toLowerCase(Locale.ROOT)
                : "";
        if (ALLOWED_CONTENT_TYPES.containsKey(contentType)) {
            return ALLOWED_CONTENT_TYPES.get(contentType);
        }
        String original = file.getOriginalFilename() != null
                ? file.getOriginalFilename().toLowerCase(Locale.ROOT)
                : "";
        for (String ext : ALLOWED_EXTENSIONS) {
            if (original.endsWith(ext) && contentType.startsWith("image/")) {
                return ext;
            }
        }
        throw new IllegalArgumentException("Chỉ hỗ trợ upload file ảnh định dạng JPG, PNG, WEBP hoặc GIF");
    }
}
