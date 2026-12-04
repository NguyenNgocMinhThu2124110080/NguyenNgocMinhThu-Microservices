import { useEffect, useState } from "react";
import { parseApiError } from "../utils/formatters";

const EMPTY_FORM = { name: "", description: "" };

export default function CatalogCrudPanel({
  title,
  entityLabel,
  namePlaceholder,
  descPlaceholder,
  service,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [detailItem, setDetailItem] = useState(null);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState("");

  async function loadItems() {
    try {
      setLoading(true);
      setPageError("");
      const data = await service.getAll();
      setItems(data);
    } catch (error) {
      setPageError(parseApiError(error, `Không thể tải danh sách ${entityLabel}.`).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function initLoad() {
      try {
        const data = await service.getAll();
        if (active) {
          setItems(data);
          setPageError("");
        }
      } catch (error) {
        if (active) {
          setPageError(parseApiError(error, `Không thể tải danh sách ${entityLabel}.`).message);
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
  }, [service, entityLabel]);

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

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setFieldErrors({});
    setSuccessMsg("");

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim() || null,
    };

    try {
      setSaving(true);
      if (editingId) {
        const updated = await service.update(editingId, payload);
        setSuccessMsg(`Đã cập nhật ${entityLabel} #${updated.id} (${updated.name}).`);
      } else {
        const created = await service.create(payload);
        setSuccessMsg(`Đã thêm ${entityLabel} mới #${created.id} (${created.name}).`);
      }
      resetForm();
      await loadItems();
    } catch (error) {
      const parsed = parseApiError(error, `Không thể lưu ${entityLabel}.`);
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
      const data = await service.getById(id);
      setEditingId(data.id);
      setFormData({
        name: data.name || "",
        description: data.description || "",
      });
    } catch (error) {
      setPageError(parseApiError(error, `Không thể tải chi tiết ${entityLabel}.`).message);
    }
  }

  async function handleViewDetail(id) {
    setPageError("");
    try {
      const data = await service.getById(id);
      setDetailItem(data);
    } catch (error) {
      setPageError(parseApiError(error, `Không thể tải chi tiết ${entityLabel}.`).message);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Bạn có chắc muốn xóa ${entityLabel} "${item.name}" (#${item.id})?`)) {
      return;
    }
    setPageError("");
    setSuccessMsg("");
    try {
      await service.delete(item.id);
      if (editingId === item.id) {
        resetForm();
      }
      if (detailItem?.id === item.id) {
        setDetailItem(null);
      }
      setSuccessMsg(`Đã xóa ${entityLabel} #${item.id} (${item.name}).`);
      await loadItems();
    } catch (error) {
      setPageError(parseApiError(error, `Không thể xóa ${entityLabel}.`).message);
    }
  }

  const filteredItems = items.filter((item) => {
    const q = keyword.trim().toLowerCase();
    if (!q) return true;
    return (
      String(item.name || "").toLowerCase().includes(q) ||
      String(item.description || "").toLowerCase().includes(q) ||
      String(item.id).includes(q)
    );
  });

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>{title}</h1>
        <button type="button" className="btn-outline" onClick={loadItems} disabled={loading}>
          Làm mới
        </button>
      </div>

      {pageError && <div className="alert-error">{pageError}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      <div className="admin-two-col">
        <section className="admin-card">
          <h2 className="admin-card-title">
            {editingId ? `Cập nhật ${entityLabel} #${editingId}` : `Thêm ${entityLabel} mới`}
          </h2>

          {formError && <div className="alert-error">{formError}</div>}

          <form onSubmit={handleSubmit} noValidate className="admin-form">
            <div className="form-field">
              <label htmlFor="catalog-name">Tên {entityLabel} *</label>
              <input
                id="catalog-name"
                name="name"
                type="text"
                placeholder={namePlaceholder}
                value={formData.name}
                onChange={handleChange}
                className={fieldErrors.name ? "input-invalid" : ""}
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-field">
              <label htmlFor="catalog-desc">Mô tả</label>
              <textarea
                id="catalog-desc"
                name="description"
                rows={3}
                placeholder={descPlaceholder}
                value={formData.description}
                onChange={handleChange}
                className={fieldErrors.description ? "input-invalid" : ""}
              />
              {fieldErrors.description && (
                <span className="field-error">{fieldErrors.description}</span>
              )}
            </div>

            <div className="admin-form-actions">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Đang lưu..." : editingId ? "Lưu thay đổi" : `Thêm ${entityLabel}`}
              </button>
              {editingId && (
                <button type="button" className="btn-outline" onClick={resetForm}>
                  Hủy sửa
                </button>
              )}
            </div>
          </form>

          {detailItem && (
            <div className="admin-detail-box">
              <div className="admin-detail-head">
                <strong>Chi tiết {entityLabel} #{detailItem.id}</strong>
                <button
                  type="button"
                  className="btn-text-close"
                  onClick={() => setDetailItem(null)}
                >
                  Đóng
                </button>
              </div>
              <div><strong>Tên:</strong> {detailItem.name}</div>
              <div><strong>Mô tả:</strong> {detailItem.description || "Không có mô tả"}</div>
            </div>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-toolbar">
            <h2 className="admin-card-title" style={{ marginBottom: 0 }}>
              Danh sách ({filteredItems.length})
            </h2>
            <input
              type="text"
              className="admin-search-input"
              placeholder={`Tìm kiếm ${entityLabel}...`}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          {loading ? (
            <p className="admin-empty-text">Đang tải dữ liệu...</p>
          ) : filteredItems.length === 0 ? (
            <p className="admin-empty-text">Chưa có {entityLabel} nào phù hợp.</p>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 64 }}>ID</th>
                    <th>Tên {entityLabel}</th>
                    <th>Mô tả</th>
                    <th style={{ width: 210 }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => (
                    <tr key={item.id}>
                      <td>#{item.id}</td>
                      <td><strong>{item.name}</strong></td>
                      <td className="text-muted-cell">{item.description || "—"}</td>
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
