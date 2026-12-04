import CatalogCrudPanel from "../../components/CatalogCrudPanel";
import { categoryService } from "../../services/categoryService";

export default function CategoryManagePage() {
  return (
    <CatalogCrudPanel
      title="Quản lý loại sản phẩm"
      entityLabel="loại sản phẩm"
      namePlaceholder="Ví dụ: Đồ uống"
      descPlaceholder="Mô tả..."
      service={categoryService}
    />
  );
}
