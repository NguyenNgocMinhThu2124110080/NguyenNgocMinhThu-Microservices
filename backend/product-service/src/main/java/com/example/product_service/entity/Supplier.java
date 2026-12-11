package com.example.product_service.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

/**
 * Entity lưu thông tin Nhà cung cấp (Supplier) trong Product Service (Mục C - Lab 02).
 */
@Entity
@Table(name = "suppliers")
public class Supplier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Mã nhà cung cấp duy nhất (ví dụ: NCC001)
    @NotBlank(message = "Mã nhà cung cấp không được để trống")
    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @NotBlank(message = "Tên nhà cung cấp không được để trống")
    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 20)
    private String phone;

    @Column(length = 100)
    private String email;

    @Column(length = 255)
    private String address;

    // Danh mục sản phẩm cung cấp (ví dụ: Thực phẩm khô, Đồ uống, Gia vị)
    @Column(length = 255)
    private String suppliedCategories;

    // Trạng thái hợp tác: true = Đang hợp tác, false = Ngừng hợp tác
    @Column(nullable = false)
    private Boolean active = true;

    public Supplier() {}

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getSuppliedCategories() {
        return suppliedCategories;
    }

    public void setSuppliedCategories(String suppliedCategories) {
        this.suppliedCategories = suppliedCategories;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}
