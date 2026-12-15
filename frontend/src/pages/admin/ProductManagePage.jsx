import { useEffect, useState } from "react";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import { supplierService } from "../../services/supplierService";
import { formatCurrency, parseApiError } from "../../utils/formatters";
import { getProductImageUrl } from "../../utils/productImages";

const EMPTY_FORM = {
  name: "",
  sku: "",
  importPrice: "",
  price: "",
  quantity: "",
  categoryId: "",
  brandId: "",
  supplierId: "",
  status: "true",
  imageUrl: "",
  imageUrls: [],
  description: "",
};

export default function ProductManagePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [keyword, setKeyword] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [filterBrandId, setFilterBrandId] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [detailProduct, setDetailProduct] = useState(null);

  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState("");

  async function loadAllData() {
    try {
      setLoading(true);
      setPageError("");
      const [prods, cats, brs, sups] = await Promise.all([
        productService.getAll(),
        categoryService.getAll(),
        brandService.getAll(),
        supplierService.getAll().catch(() => []),
      ]);
      setProducts(prods);
      setCategories(cats);
      setBrands(brs);
      setSuppliers(sups);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tải danh sách sản phẩm.").message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function initLoad() {
      try {
        const [prods, cats, brs, sups] = await Promise.all([
          productService.getAll(),
          categoryService.getAll(),
          brandService.getAll(),
          supplierService.getAll().catch(() => []),
        ]);
        if (active) {
          setProducts(prods);
          setCategories(cats);
          setBrands(brs);
          setSuppliers(sups);
          setPageError("");
        }
      } catch (error) {
        if (active) {
          setPageError(parseApiError(error, "Không thể tải danh sách sản phẩm.").message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    initLoad();
    return () => {
      active = false;
    };
  }, []);

  function resetForm() {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setFormError("");
    setFieldErrors({});
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  async function handleImageFilesChange(e) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setFormError("");
    try {
      setUploadingImages(true);
      const uploadedUrls = await productService.uploadImages(files);
      setFormData((prev) => {
        const merged = Array.from(new Set([...(prev.imageUrls || []), ...uploadedUrls]));
        return {
          ...prev,
          imageUrl: prev.imageUrl || merged[0] || "",
          imageUrls: merged,
        };
      });
    } catch (error) {
      setFormError(parseApiError(error, "Không thể tải ảnh sản phẩm lên.").message);
    } finally {
      setUploadingImages(false);
      e.target.value = "";
    }
  }

  function handleSetMainImage(url) {
    setFormData((prev) => {
      const rest = (prev.imageUrls || []).filter((item) => item !== url);
      return {
        ...prev,
        imageUrl: url,
        imageUrls: [url, ...rest],
      };
    });
  }

  function handleRemoveImage(url) {
    setFormData((prev) => {
      const nextList = (prev.imageUrls || []).filter((item) => item !== url);
      const nextMain = prev.imageUrl === url ? nextList[0] || "" : prev.imageUrl;
      return {
        ...prev,
        imageUrl: nextMain,
        imageUrls: nextList,
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});
    setSuccessMsg("");

    const gallery = formData.imageUrls || [];
    const mainImage = formData.imageUrl || gallery[0] || null;
    const payload = {
      name: formData.name.trim(),
      sku: formData.sku.trim() || null,
      importPrice: formData.importPrice === "" ? null : Number(formData.importPrice),
      price: formData.price === "" ? null : Number(formData.price),
      quantity: formData.quantity === "" ? null : Number(formData.quantity),
      categoryId: formData.categoryId === "" ? null : Number(formData.categoryId),
      brandId: formData.brandId === "" ? null : Number(formData.brandId),
      supplierId: formData.supplierId === "" ? null : Number(formData.supplierId),
      status: formData.status === "true",
      imageUrl: mainImage,
      imageUrls: gallery,
      description: formData.description.trim() || null,
    };

    try {
      setSaving(true);
      if (editingId) {
        const updated = await productService.update(editingId, payload);
        setSuccessMsg(`Đã cập nhật sản phẩm #${updated.id} (${updated.name}).`);
      } else {
        const created = await productService.create(payload);
        setSuccessMsg(`Đã thêm sản phẩm mới #${created.id} (${created.name}).`);
      }
      resetForm();
      await loadAllData();
    } catch (error) {
      const parsed = parseApiError(error, "Không thể lưu thông tin sản phẩm.");
      setFormError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSaving(false);
    }
  }

  async function handleStartEdit(id) {
    setFormError("");
    setFieldErrors({});
    setSuccessMsg("");
    try {
      const data = await productService.getById(id);
      setEditingId(data.id);
      setFormData({
        name: data.name || "",
        sku: data.sku || "",
        importPrice: data.importPrice ?? "",
        price: data.price ?? "",
        quantity: data.quantity ?? "",
        categoryId: data.categoryId ? String(data.categoryId) : "",
        brandId: data.brandId ? String(data.brandId) : "",
        supplierId: data.supplierId ? String(data.supplierId) : "",
        status: data.status === false ? "false" : "true",
        imageUrl: data.imageUrl || "",
        imageUrls:
          data.imageUrls && data.imageUrls.length > 0
            ? data.imageUrls
            : data.imageUrl
            ? [data.imageUrl]
            : [],
        description: data.description || "",
      });
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tải thông tin sản phẩm.").message);
    }
  }

  async function handleViewDetail(id) {
    setPageError("");
    try {
      const data = await productService.getById(id);
      setDetailProduct(data);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tải chi tiết sản phẩm.").message);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${item.name}" (#${item.id})?`)) {
      return;
    }
    setPageError("");
    setSuccessMsg("");
    try {
      await productService.delete(item.id);
      if (editingId === item.id) {
        resetForm();
      }
      if (detailProduct?.id === item.id) {
        setDetailProduct(null);
      }
      setSuccessMsg(`Đã xóa sản phẩm #${item.id} (${item.name}).`);
      await loadAllData();
    } catch (error) {
      setPageError(parseApiError(error, "Không thể xóa sản phẩm.").message);
    }
  }

  const filteredProducts = products.filter((item) => {
    const matchCategory =
      !filterCategoryId || String(item.categoryId) === String(filterCategoryId);
    const matchBrand =
      !filterBrandId || String(item.brandId) === String(filterBrandId);
    const q = keyword.trim().toLowerCase();
    const matchKeyword =
      !q ||
      String(item.name || "").toLowerCase().includes(q) ||
      String(item.id).includes(q);
    return matchCategory && matchBrand && matchKeyword;
  });

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Quản lý sản phẩm
        </h1>
        <button type="button" className="btn-outline" onClick={loadAllData} disabled={loading}>
          Làm mới
        </button>
      </div>

      {pageError && <div className="alert-error">{pageError}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      <div className="admin-two-col admin-two-col-wide">
        <section className="admin-card">
          <h2 className="admin-card-title">
            {editingId ? `Cập nhật sản phẩm #${editingId}` : "Thêm sản phẩm mới"}
          </h2>

          {formError && <div className="alert-error">{formError}</div>}

          <form onSubmit={handleSubmit} noValidate className="admin-form">
            <div className="form-field">
              <label htmlFor="prod-name">Tên sản phẩm *</label>
              <input
                id="prod-name"
                name="name"
                type="text"
                placeholder="Ví dụ: Sữa tươi TH True Milk 1L"
                value={formData.name}
                onChange={handleChange}
                className={fieldErrors.name ? "input-invalid" : ""}
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="prod-sku">Mã vạch / SKU</label>
                <input
                  id="prod-sku"
                  name="sku"
                  type="text"
                  placeholder="Ví dụ: SKU-8934563"
                  value={formData.sku}
                  onChange={handleChange}
                />
              </div>

              <div className="form-field">
                <label htmlFor="prod-importPrice">Giá nhập (VNĐ)</label>
                <input
                  id="prod-importPrice"
                  name="importPrice"
                  type="number"
                  step="any"
                  placeholder="25000"
                  value={formData.importPrice}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="prod-supplier">Nhà cung cấp</label>
              <select id="prod-supplier" name="supplierId" value={formData.supplierId} onChange={handleChange}>
                <option value="">-- Không chọn NCC --</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.code} - {sup.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="prod-price">Giá bán (VNĐ) *</label>
                <input
                  id="prod-price"
                  name="price"
                  type="number"
                  step="any"
                  placeholder="32000"
                  value={formData.price}
                  onChange={handleChange}
                  className={fieldErrors.price ? "input-invalid" : ""}
                />
                {fieldErrors.price && <span className="field-error">{fieldErrors.price}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="prod-quantity">Số lượng tồn *</label>
                <input
                  id="prod-quantity"
                  name="quantity"
                  type="number"
                  placeholder="100"
                  value={formData.quantity}
                  onChange={handleChange}
                  className={fieldErrors.quantity ? "input-invalid" : ""}
                />
                {fieldErrors.quantity && (
                  <span className="field-error">{fieldErrors.quantity}</span>
                )}
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="prod-category">Loại sản phẩm *</label>
                <select
                  id="prod-category"
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                  className={fieldErrors.categoryId ? "input-invalid" : ""}
                >
                  <option value="">-- Chọn loại --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.categoryId && (
                  <span className="field-error">{fieldErrors.categoryId}</span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="prod-brand">Thương hiệu *</label>
                <select
                  id="prod-brand"
                  name="brandId"
                  value={formData.brandId}
                  onChange={handleChange}
                  className={fieldErrors.brandId ? "input-invalid" : ""}
                >
                  <option value="">-- Chọn thương hiệu --</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.brandId && (
                  <span className="field-error">{fieldErrors.brandId}</span>
                )}
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="prod-status">Trạng thái bán</label>
                <select
                  id="prod-status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="true">Đang bán</option>
                  <option value="false">Ngừng kinh doanh</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="prod-images">Hình ảnh sản phẩm (chọn từ máy)</label>
                <div className="image-upload-control">
                  <label htmlFor="prod-images" className="btn-soft image-upload-btn">
                    {uploadingImages
                      ? "Đang tải ảnh..."
                      : editingId
                      ? "+ Chọn thêm ảnh (nhiều ảnh)"
                      : "+ Chọn ảnh từ máy (nhiều ảnh)"}
                  </label>
                  <input
                    id="prod-images"
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingImages}
                    onChange={handleImageFilesChange}
                    style={{ display: "none" }}
                  />
                  <span className="image-upload-hint">
                    Hỗ trợ JPG, PNG, WEBP, GIF — có thể chọn nhiều ảnh cùng lúc
                  </span>
                </div>
                {fieldErrors.imageUrl && (
                  <span className="field-error">{fieldErrors.imageUrl}</span>
                )}
              </div>
            </div>

            {formData.imageUrls && formData.imageUrls.length > 0 && (
              <div className="image-gallery-grid">
                {formData.imageUrls.map((url, idx) => {
                  const isMain = (formData.imageUrl || formData.imageUrls[0]) === url;
                  return (
                    <div
                      key={`${url}-${idx}`}
                      className={`image-thumb-card ${isMain ? "image-thumb-main" : ""}`}
                    >
                      <img
                        src={url}
                        alt={`Ảnh sản phẩm ${idx + 1}`}
                        onError={(e) => {
                          e.currentTarget.src = "/images/default-product.jpg";
                        }}
                      />
                      <div className="image-thumb-actions">
                        {isMain ? (
                          <span className="image-main-badge">Ảnh chính</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-thumb-set"
                            onClick={() => handleSetMainImage(url)}
                          >
                            Đặt ảnh chính
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-thumb-remove"
                          title="Xóa ảnh này"
                          onClick={() => handleRemoveImage(url)}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="prod-desc">Mô tả sản phẩm</label>
              <textarea
                id="prod-desc"
                name="description"
                rows={3}
                placeholder="Thông tin chi tiết, quy cách đóng gói..."
                value={formData.description}
                onChange={handleChange}
              />
            </div>

            <div className="admin-form-actions">
              <button type="submit" className="btn-primary" disabled={saving || uploadingImages}>
                {uploadingImages
                  ? "Đang tải ảnh..."
                  : saving
                  ? "Đang lưu..."
                  : editingId
                  ? "Lưu thay đổi"
                  : "Thêm sản phẩm"}
              </button>
              {editingId && (
                <button type="button" className="btn-outline" onClick={resetForm}>
                  Hủy sửa
                </button>
              )}
            </div>
          </form>

          {detailProduct && (
            <div className="admin-detail-box">
              <div className="admin-detail-head">
                <strong>Chi tiết sản phẩm #{detailProduct.id}</strong>
                <button
                  type="button"
                  className="btn-text-close"
                  onClick={() => setDetailProduct(null)}
                >
                  Đóng
                </button>
              </div>
              <div className="admin-product-detail-preview">
                <img
                  src={getProductImageUrl(detailProduct)}
                  alt={detailProduct.name}
                  onError={(e) => {
                    e.currentTarget.src = "/images/default-product.jpg";
                  }}
                />
                <div>
                  <div><strong>{detailProduct.name}</strong> {detailProduct.sku ? `(${detailProduct.sku})` : ""}</div>
                  <div>Loại: {detailProduct.categoryName || "—"} | Hãng: {detailProduct.brandName || "—"} {detailProduct.supplierName ? `| NCC: ${detailProduct.supplierName}` : ""}</div>
                  <div>Giá bán: <strong style={{ color: "var(--coral-accent)" }}>{formatCurrency(detailProduct.price)}</strong> {detailProduct.importPrice ? `(Giá nhập: ${formatCurrency(detailProduct.importPrice)})` : ""}</div>
                  <div>Tồn kho: {detailProduct.quantity} | {detailProduct.status !== false ? "Đang bán" : "Ngừng bán"}</div>
                </div>
              </div>
              <div style={{ marginTop: 8 }}>
                <strong>Mô tả:</strong> {detailProduct.description || "Chưa có mô tả."}
              </div>
              {detailProduct.imageUrls && detailProduct.imageUrls.length > 1 && (
                <div className="detail-gallery-strip" style={{ marginTop: 10 }}>
                  {detailProduct.imageUrls.map((url, idx) => (
                    <img
                      key={`${url}-${idx}`}
                      src={url}
                      alt={`${detailProduct.name} - ${idx + 1}`}
                      onError={(e) => {
                        e.currentTarget.src = "/images/default-product.jpg";
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-toolbar" style={{ flexWrap: "wrap" }}>
            <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
              Danh sách sản phẩm ({filteredProducts.length})
            </h2>
            <div className="admin-filter-row">
              <input
                type="text"
                className="admin-search-input"
                placeholder="Tìm tên sản phẩm..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
              <select
                className="admin-filter-select"
                value={filterCategoryId}
                onChange={(e) => setFilterCategoryId(e.target.value)}
              >
                <option value="">Tất cả loại</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <select
                className="admin-filter-select"
                value={filterBrandId}
                onChange={(e) => setFilterBrandId(e.target.value)}
              >
                <option value="">Tất cả hãng</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p className="admin-empty-text">Đang tải sản phẩm...</p>
          ) : filteredProducts.length === 0 ? (
            <p className="admin-empty-text">Không có sản phẩm nào phù hợp.</p>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Sản phẩm</th>
                    <th>Phân loại</th>
                    <th>Giá bán</th>
                    <th>Tồn</th>
                    <th>Trạng thái</th>
                    <th style={{ width: 205 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((item) => (
                    <tr key={item.id}>
                      <td>#{item.id}</td>
                      <td>
                        <div className="admin-table-prod">
                          <img
                            src={getProductImageUrl(item)}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.src = "/images/default-product.jpg";
                            }}
                          />
                          <strong>{item.name}</strong>
                        </div>
                      </td>
                      <td>
                        <div className="product-meta">
                          {item.categoryName && <span className="tag">{item.categoryName}</span>}
                          {item.brandName && <span className="tag tag-ivory">{item.brandName}</span>}
                        </div>
                      </td>
                      <td>
                        <strong style={{ color: "var(--coral-accent)" }}>
                          {formatCurrency(item.price)}
                        </strong>
                      </td>
                      <td>{item.quantity}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            item.status !== false && (item.quantity ?? 0) > 0
                              ? "badge-completed"
                              : "badge-cancelled"
                          }`}
                        >
                          {item.status === false
                            ? "Ngừng bán"
                            : (item.quantity ?? 0) > 0
                            ? "Đang bán"
                            : "Hết hàng"}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-sm btn-sm-info"
                            onClick={() => handleViewDetail(item.id)}
                          >
                            Chi tiết
                          </button>
                          <button
                            type="button"
                            className="btn-sm btn-sm-edit"
                            onClick={() => handleStartEdit(item.id)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn-sm btn-sm-delete"
                            onClick={() => handleDelete(item)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
