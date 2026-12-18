import { useEffect, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { productService } from "../../services/productService";
import { inventoryService } from "../../services/inventoryService";
import { categoryService } from "../../services/categoryService";
import { brandService } from "../../services/brandService";
import ProductCard from "../../components/ProductCard";

export default function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { cartCount = 0, addToCart } = useOutletContext() || {};

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const selectedCategory = searchParams.get("categoryId") || "";
  const selectedBrand = searchParams.get("brandId") || "";
  const searchKeyword = searchParams.get("search") || "";
  const [fetching, setFetching] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    Promise.all([
      categoryService.getAll().catch(() => []),
      brandService.getAll().catch(() => []),
    ]).then(([cats, brs]) => {
      setCategories(cats);
      setBrands(brs);
    });
  }, []);

  useEffect(() => {
    async function loadProducts() {
      try {
        setFetching(true);
        setErrorMessage("");
        const params = {};
        if (selectedCategory) params.categoryId = selectedCategory;
        if (selectedBrand) params.brandId = selectedBrand;
        if (searchKeyword.trim()) params.search = searchKeyword.trim();
        const [data, invList] = await Promise.all([
          productService.getAll(params),
          inventoryService.getAll().catch(() => []),
        ]);
        const stockMap = new Map(invList.map((inv) => [Number(inv.productId), inv.quantity]));
        const merged = data
          .filter((p) => p.status !== false)
          .map((p) => ({
            ...p,
            quantity: stockMap.has(Number(p.id)) ? stockMap.get(Number(p.id)) : p.quantity,
          }));
        if (selectedCategory && searchKeyword.trim()) {
          const kw = searchKeyword.trim().toLowerCase();
          setProducts(merged.filter((p) => String(p.name || "").toLowerCase().includes(kw)));
        } else {
          setProducts(merged);
        }
      } catch {
        setErrorMessage("Không thể tải danh sách sản phẩm từ Product Service.");
      } finally {
        setFetching(false);
      }
    }
    loadProducts();
  }, [selectedCategory, selectedBrand, searchKeyword]);

  function handleCategoryChange(categoryId) {
    const nextParams = {};
    if (categoryId) nextParams.categoryId = categoryId;
    if (selectedBrand) nextParams.brandId = selectedBrand;
    if (searchKeyword.trim()) nextParams.search = searchKeyword.trim();
    setSearchParams(nextParams);
  }

  function handleClearBrand() {
    const nextParams = {};
    if (selectedCategory) nextParams.categoryId = selectedCategory;
    if (searchKeyword.trim()) nextParams.search = searchKeyword.trim();
    setSearchParams(nextParams);
  }

  function handleClearSearch() {
    const nextParams = {};
    if (selectedCategory) nextParams.categoryId = selectedCategory;
    if (selectedBrand) nextParams.brandId = selectedBrand;
    setSearchParams(nextParams);
  }

  function handleAddToCart(product, quantity) {
    if (addToCart) return addToCart(product, quantity);
    return undefined;
  }

  const activeCategoryName =
    categories.find((c) => String(c.id) === String(selectedCategory))?.name || "";
  const activeBrandName =
    brands.find((b) => String(b.id) === String(selectedBrand))?.name ||
    (selectedBrand ? `#${selectedBrand}` : "");

  return (
    <div className="mt-section">
      <div className="mt-section-bar">
        <h2>
          {activeCategoryName ? activeCategoryName.toUpperCase() : "TẤT CẢ SẢN PHẨM"} (
          {products.length})
        </h2>
        {cartCount > 0 && (
          <Link to="/cart" className="mt-section-more">
            Xem giỏ hàng ({cartCount}) →
          </Link>
        )}
      </div>

      <div className="category-chips" style={{ marginBottom: 4 }}>
        <button
          type="button"
          className={selectedCategory === "" ? "chip active" : "chip"}
          onClick={() => handleCategoryChange("")}
        >
          Tất cả
        </button>
        {categories.map((cat) => (
          <button
            type="button"
            key={cat.id}
            className={String(selectedCategory) === String(cat.id) ? "chip active" : "chip"}
            onClick={() => handleCategoryChange(String(cat.id))}
          >
            {cat.name}
          </button>
        ))}

        {selectedBrand && (
          <button
            type="button"
            className="chip active"
            onClick={handleClearBrand}
            title="Bỏ lọc thương hiệu"
          >
            Thương hiệu: {activeBrandName} ×
          </button>
        )}
        {searchKeyword.trim() && (
          <button
            type="button"
            className="chip active"
            onClick={handleClearSearch}
            title="Xóa từ khóa tìm kiếm"
          >
            Tìm: &ldquo;{searchKeyword.trim()}&rdquo; ×
          </button>
        )}
      </div>

      {errorMessage && <div className="alert-error">{errorMessage}</div>}

      {fetching ? (
        <p className="admin-empty-text">Đang tải danh sách sản phẩm...</p>
      ) : products.length === 0 ? (
        <p className="admin-empty-text">Không tìm thấy sản phẩm phù hợp.</p>
      ) : (
        <div className="mt-product-grid-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}
