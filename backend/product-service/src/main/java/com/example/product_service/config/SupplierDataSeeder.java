package com.example.product_service.config;

import com.example.product_service.entity.Supplier;
import com.example.product_service.repository.SupplierRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Tự động tạo dữ liệu Nhà cung cấp mẫu nếu bảng suppliers còn trống.
 */
@Component
public class SupplierDataSeeder implements CommandLineRunner {

    private final SupplierRepository supplierRepository;

    public SupplierDataSeeder(SupplierRepository supplierRepository) {
        this.supplierRepository = supplierRepository;
    }

    @Override
    public void run(String... args) {
        if (supplierRepository.count() > 0) return;

        Supplier s1 = new Supplier();
        s1.setCode("NCC001");
        s1.setName("Công ty CP Acecook Việt Nam");
        s1.setPhone("02838154064");
        s1.setEmail("contact@acecookvietnam.vn");
        s1.setAddress("Lô II-3, Đường số 11, KCN Tân Bình, TP.HCM");
        s1.setSuppliedCategories("Thực phẩm khô, Mì ăn liền");
        s1.setActive(true);
        supplierRepository.save(s1);

        Supplier s2 = new Supplier();
        s2.setCode("NCC002");
        s2.setName("Công ty CP Sữa Việt Nam (Vinamilk)");
        s2.setPhone("02854155555");
        s2.setEmail("vinamilk@vinamilk.com.vn");
        s2.setAddress("10 Tân Trào, Quận 7, TP.HCM");
        s2.setSuppliedCategories("Sữa, Đồ uống dinh dưỡng");
        s2.setActive(true);
        supplierRepository.save(s2);

        Supplier s3 = new Supplier();
        s3.setCode("NCC003");
        s3.setName("Nhà phân phối Hàng Tiêu Dùng Sài Gòn");
        s3.setPhone("0909888777");
        s3.setEmail("sales@saigonfmcg.vn");
        s3.setAddress("255 Nguyễn Văn Linh, Quận 7, TP.HCM");
        s3.setSuppliedCategories("Nước giải khát, Hóa phẩm gia dụng");
        s3.setActive(true);
        supplierRepository.save(s3);
    }
}
