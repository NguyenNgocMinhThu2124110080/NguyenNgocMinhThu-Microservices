import { useEffect, useState } from "react";
import { supplierService } from "../../services/supplierService";
import { parseApiError } from "../../utils/formatters";

const EMPTY_FORM = {
  code: "",
  name: "",
  phone: "",
  email: "",
  address: "",
  suppliedCategories: "",
  active: "true",
};

export default function SupplierManagePage() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState("");

  async function loadData(search = "") {
    try {
      setLoading(true);
      setPageError("");
      const params = search.trim() ? { search: search.trim() } : undefined;
      const data = await supplierService.getAll(params);
      setSuppliers(data);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể tải danh sách nhà cung cấp (8081).").message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    supplierService.getAll()
      .then((data) => {
        if (active) {
          setSuppliers(data);
          setPageError("");
        }
      })
      .catch((error) => {
        if (active) setPageError(parseApiError(error, "Không thể tải danh sách nhà cung cấp (8081).").message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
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
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});
    setSuccessMsg("");

    const payload = {
      code: formData.code.trim(),
      name: formData.name.trim(),
      phone: formData.phone.trim() || null,
      email: formData.email.trim() || null,
      address: formData.address.trim() || null,
      suppliedCategories: formData.suppliedCategories.trim() || null,
      active: formData.active === "true",
    };

    try {
      setSaving(true);
      if (editingId) {
        const updated = await supplierService.update(editingId, payload);
        setSuccessMsg(`Đã cập nhật nhà cung cấp ${updated.code} (${updated.name}).`);
      } else {
        const created = await supplierService.create(payload);
        setSuccessMsg(`Đã thêm nhà cung cấp ${created.code} (${created.name}).`);
      }
      resetForm();
      await loadData(keyword);
    } catch (error) {
      const parsed = parseApiError(error, "Không thể lưu nhà cung cấp.");
      setFormError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item) {
    setFormError("");
    setFieldErrors({});
    setSuccessMsg("");
    setEditingId(item.id);
    setFormData({
      code: item.code || "",
      name: item.name || "",
      phone: item.phone || "",
      email: item.email || "",
      address: item.address || "",
      suppliedCategories: item.suppliedCategories || "",
      active: item.active === false ? "false" : "true",
    });
  }

  async function handleToggle(item) {
    try {
      setPageError("");
      await supplierService.toggleActive(item.id);
      setSuccessMsg(`Đã đổi trạng thái hợp tác của "${item.name}".`);
      await loadData(keyword);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể cập nhật trạng thái.").message);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Xóa nhà cung cấp "${item.name}" (${item.code})?`)) return;
    try {
      setPageError("");
      await supplierService.delete(item.id);
      if (editingId === item.id) resetForm();
      setSuccessMsg(`Đã xóa nhà cung cấp ${item.code}.`);
      await loadData(keyword);
    } catch (error) {
      setPageError(parseApiError(error, "Không thể xóa nhà cung cấp.").message);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Quản lý nhà cung cấp
        </h1>
        <button type="button" className="btn-outline" onClick={() => loadData(keyword)} disabled={loading}>
          Làm mới
        </button>
      </div>

      {pageError && <div className="alert-error">{pageError}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      <div className="admin-two-col admin-two-col-wide">
        <section className="admin-card">
          <h2 className="admin-card-title">
            {editingId ? `Cập nhật NCC #${editingId}` : "Thêm nhà cung cấp mới"}
          </h2>
          {formError && <div className="alert-error">{formError}</div>}

          <form onSubmit={handleSubmit} noValidate className="admin-form">
            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="sup-code">Mã NCC *</label>
                <input
                  id="sup-code"
                  name="code"
                  type="text"
                  placeholder="NCC004"
                  value={formData.code}
                  onChange={handleChange}
                  className={fieldErrors.code ? "input-invalid" : ""}
                />
                {fieldErrors.code && <span className="field-error">{fieldErrors.code}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="sup-active">Hợp tác</label>
                <select id="sup-active" name="active" value={formData.active} onChange={handleChange}>
                  <option value="true">Đang hợp tác</option>
                  <option value="false">Ngừng hợp tác</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="sup-name">Tên nhà cung cấp *</label>
              <input
                id="sup-name"
                name="name"
                type="text"
                placeholder="Công ty TNHH..."
                value={formData.name}
                onChange={handleChange}
                className={fieldErrors.name ? "input-invalid" : ""}
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="sup-phone">Số điện thoại</label>
                <input id="sup-phone" name="phone" type="text" value={formData.phone} onChange={handleChange} />
              </div>

              <div className="form-field">
                <label htmlFor="sup-email">Email</label>
                <input
                  id="sup-email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={fieldErrors.email ? "input-invalid" : ""}
                />
                {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="sup-cats">Danh mục hàng cung cấp</label>
              <input
                id="sup-cats"
                name="suppliedCategories"
                type="text"
                placeholder="Thực phẩm khô, Nước uống..."
                value={formData.suppliedCategories}
                onChange={handleChange}
              />
            </div>

            <div className="form-field">
              <label htmlFor="sup-address">Địa chỉ</label>
              <input id="sup-address" name="address" type="text" value={formData.address} onChange={handleChange} />
            </div>

            <div className="admin-form-actions">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Thêm nhà cung cấp"}
              </button>
              {editingId && (
                <button type="button" className="btn-outline" onClick={resetForm}>
                  Hủy sửa
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="admin-card">
          <div className="admin-toolbar" style={{ flexWrap: "wrap" }}>
            <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
              Danh sách nhà cung cấp ({suppliers.length})
            </h2>
            <div className="admin-filter-row">
              <input
                type="text"
                className="admin-search-input"
                placeholder="Tìm mã hoặc tên NCC..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
              <button type="button" className="btn-outline" onClick={() => loadData(keyword)}>
                Tìm
              </button>
            </div>
          </div>

          {loading ? (
            <p className="admin-empty-text">Đang tải...</p>
          ) : suppliers.length === 0 ? (
            <p className="admin-empty-text">Chưa có nhà cung cấp nào.</p>
          ) : (
            <div className="table-responsive" style={{ marginTop: 14 }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Nhà cung cấp</th>
                    <th>Liên hệ</th>
                    <th>Danh mục cung cấp</th>
                    <th>Trạng thái</th>
                    <th style={{ width: 210 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.code}</strong></td>
                      <td>
                        <div><strong>{item.name}</strong></div>
                        <div className="text-muted-cell" style={{ fontSize: "0.8rem" }}>{item.address || "—"}</div>
                      </td>
                      <td>
                        <div>{item.phone || "—"}</div>
                        <div className="text-muted-cell" style={{ fontSize: "0.78rem" }}>{item.email || ""}</div>
                      </td>
                      <td>{item.suppliedCategories || "—"}</td>
                      <td>
                        <span className={`status-badge ${item.active !== false ? "badge-completed" : "badge-cancelled"}`}>
                          {item.active !== false ? "Đang hợp tác" : "Ngừng hợp tác"}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn-sm btn-sm-edit" onClick={() => handleEdit(item)}>
                            Sửa
                          </button>
                          <button type="button" className="btn-sm btn-sm-info" onClick={() => handleToggle(item)}>
                            Đổi TT
                          </button>
                          <button type="button" className="btn-sm btn-sm-delete" onClick={() => handleDelete(item)}>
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
