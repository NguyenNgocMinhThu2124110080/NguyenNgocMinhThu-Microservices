package com.example.product_service.config;

import com.example.product_service.entity.Product;
import com.example.product_service.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Tự động bổ sung hoặc cập nhật đường dẫn ảnh mẫu thực tế cho các sản phẩm chưa có ảnh upload riêng.
 */
@Component
public class ProductImageDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(ProductImageDataSeeder.class);

    private static final Map<String, String> SKU_IMAGE_MAP = Map.ofEntries(
            Map.entry("SKU-HH-TCC", "/images/products/mi-hao-hao-tom-chua-cay.jpg"),
            Map.entry("SKU-HH-STH", "/images/products/mi-hao-hao-sa-te-hanh.jpg"),
            Map.entry("SKU-DN-PB", "/images/products/pho-bo-de-nhat.jpg"),
            Map.entry("SKU-CC-24L", "/images/products/thung-coca-cola-24-lon.jpg"),
            Map.entry("SKU-TX-500", "/images/products/tra-xanh-khong-do-500ml.jpg"),
            Map.entry("SKU-LV-500", "/images/products/nuoc-suoi-lavie-500ml.jpg"),
            Map.entry("SKU-NC-180", "/images/products/ca-phe-sua-da-nescafe-lon.jpg"),
            Map.entry("SKU-VNM-48", "/images/products/thung-sua-tuoi-vinamilk-48.jpg"),
            Map.entry("SKU-TH-1L", "/images/products/sua-tuoi-th-true-milk-1l.jpg"),
            Map.entry("SKU-NSPN-380", "/images/products/sua-dac-ngoi-sao-phuong-nam.png"),
            Map.entry("SKU-VNM-SC4", "/images/products/sua-chua-vinamilk-4-hu.png"),
            Map.entry("SKU-CS-NM500", "/images/products/nuoc-mam-chinsu-500ml.jpg"),
            Map.entry("SKU-CS-TO250", "/images/products/tuong-ot-chinsu-250g.png"),
            Map.entry("SKU-CS-HN400", "/images/products/hat-nem-chinsu-400g.png"),
            Map.entry("SKU-BBC-384", "/images/products/banh-quy-bo-bibica-384g.webp")
    );

    private final ProductRepository productRepository;

    public ProductImageDataSeeder(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Override
    public void run(String... args) {
        List<Product> allProducts = productRepository.findAll();
        if (allProducts.isEmpty()) {
            return;
        }

        int updated = 0;
        for (Product product : allProducts) {
            String currentUrl = product.getImageUrl();
            boolean isSeededOrEmpty = currentUrl == null || currentUrl.isBlank()
                    || currentUrl.startsWith("/images/products/");
            if (!isSeededOrEmpty) {
                continue;
            }
            String resolved = resolveImageUrl(product);
            if (resolved != null && !resolved.equals(currentUrl)) {
                product.setImageUrl(resolved);
                if (product.getImageUrls() == null || product.getImageUrls().isEmpty()
                        || (product.getImageUrls().size() == 1 && product.getImageUrls().get(0).startsWith("/images/products/"))) {
                    product.setImageUrls(List.of(resolved));
                }
                productRepository.save(product);
                updated++;
            }
        }
        if (updated > 0) {
            log.info("Da dong bo anh san pham thuc te cho {} san pham mau.", updated);
        }
    }

    private String resolveImageUrl(Product product) {
        if (product.getSku() != null && !product.getSku().isBlank()) {
            String matched = SKU_IMAGE_MAP.get(product.getSku().trim().toUpperCase(Locale.ROOT));
            if (matched != null) {
                return matched;
            }
        }

        String name = normalize(product.getName());
        if (name.contains("tom chua cay")) return SKU_IMAGE_MAP.get("SKU-HH-TCC");
        if (name.contains("sa te hanh")) return SKU_IMAGE_MAP.get("SKU-HH-STH");
        if (name.contains("pho bo") || name.contains("de nhat")) return SKU_IMAGE_MAP.get("SKU-DN-PB");
        if (name.contains("coca")) return SKU_IMAGE_MAP.get("SKU-CC-24L");
        if (name.contains("tra xanh") || name.contains("khong do")) return SKU_IMAGE_MAP.get("SKU-TX-500");
        if (name.contains("lavie") || name.contains("nuoc suoi")) return SKU_IMAGE_MAP.get("SKU-LV-500");
        if (name.contains("nescafe") || name.contains("ca phe")) return SKU_IMAGE_MAP.get("SKU-NC-180");
        if (name.contains("sua tuoi vinamilk") || name.contains("48 hop")) return SKU_IMAGE_MAP.get("SKU-VNM-48");
        if (name.contains("th true milk")) return SKU_IMAGE_MAP.get("SKU-TH-1L");
        if (name.contains("ngoi sao phuong nam") || name.contains("sua dac")) return SKU_IMAGE_MAP.get("SKU-NSPN-380");
        if (name.contains("sua chua")) return SKU_IMAGE_MAP.get("SKU-VNM-SC4");
        if (name.contains("nuoc mam")) return SKU_IMAGE_MAP.get("SKU-CS-NM500");
        if (name.contains("tuong ot")) return SKU_IMAGE_MAP.get("SKU-CS-TO250");
        if (name.contains("hat nem")) return SKU_IMAGE_MAP.get("SKU-CS-HN400");
        if (name.contains("banh quy") || name.contains("bibica")) return SKU_IMAGE_MAP.get("SKU-BBC-384");
        return null;
    }

    private String normalize(String input) {
        if (input == null) {
            return "";
        }
        String decomposed = Normalizer.normalize(input, Normalizer.Form.NFD);
        return decomposed
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'd')
                .toLowerCase(Locale.ROOT)
                .trim();
    }
}
