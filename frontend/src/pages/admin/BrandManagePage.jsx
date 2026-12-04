import CatalogCrudPanel from "../../components/CatalogCrudPanel";
import { brandService } from "../../services/brandService";

export default function BrandManagePage() {
  return (
    <CatalogCrudPanel
      title="Quản lý thương hiệu"
      entityLabel="thương hiệu"
      namePlaceholder="Ví dụ: Vinamilk"
      descPlaceholder="Mô tả..."
      service={brandService}
    />
  );
}
