import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { categoryService } from "../../services/categoryService";
import { productService } from "../../services/productService";

function CategorySvg({ name = "" }) {
  const lower = name.toLowerCase();
  if (lower.includes("uống") || lower.includes("nước")) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7 8h10l-1 12H8L7 8Z" fill="#DCEBFA" />
        <path d="M6 8h12M12 8l2-5h3" />
      </svg>
    );
  }
  if (lower.includes("sữa")) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 3h6v3l2.5 3v11a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V9L9 6V3Z" fill="#DCEBFA" />
        <path d="M8.5 13.5h7" />
      </svg>
    );
  }
  if (lower.includes("bánh") || lower.includes("kẹo") || lower.includes("snack")) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="6" y="4" width="12" height="16" rx="2" fill="#FBF4EA" />
        <circle cx="12" cy="12" r="2.5" fill="#DCEBFA" />
        <path d="M6 7.5h12M6 16.5h12" />
      </svg>
    );
  }
  if (lower.includes("gia vị") || lower.includes("nước chấm")) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 3h4v3l2 2.5V20a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 20V8.5L10 6V3Z" fill="#FBF4EA" />
        <path d="M8.5 13h7" />
      </svg>
    );
  }
  if (lower.includes("khô") || lower.includes("mì")) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 12h16a8 8 0 0 1-16 0Z" fill="#DCEBFA" />
        <path d="M8 12V7M12 12V6M16 12V8" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="7" height="7" rx="1.5" fill="#DCEBFA" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" fill="#DCEBFA" />
    </svg>
  );
}

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHomeData() {
      try {
        const [cats, prods] = await Promise.all([
          categoryService.getAll(),
          productService.getAll(),
        ]);
        setCategories(cats);
        setFeaturedProducts(prods.slice(0, 4));
      } catch {
        setError("Không thể kết nối đến Product Service (cổng 8081).");
      }
    }
    loadHomeData();
  }, []);

  return (
    <div>
      {error && <div className="alert-error">{error}</div>}

      <div className="home-top-grid">
        <aside className="category-sidebar">
          <div className="category-sidebar-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            <span>Danh mục sản phẩm</span>
          </div>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?categoryId=${cat.id}`}
              className="category-sidebar-item"
            >
              <span className="category-sidebar-left">
                <span className="cat-icon-badge">
                  <CategorySvg name={cat.name} />
                </span>
                <span>{cat.name}</span>
              </span>
              <span style={{ color: "#9aa8bc" }}>›</span>
            </Link>
          ))}
          <Link to="/products" className="category-sidebar-item">
            <span className="category-sidebar-left">
              <span className="cat-icon-badge">
                <CategorySvg name="all" />
              </span>
              <span>Tất cả sản phẩm</span>
            </span>
            <span style={{ color: "#9aa8bc" }}>›</span>
          </Link>
        </aside>

        <div className="home-hero-col">
          <section className="hero-box">
            <div className="hero-text">
              <span className="hero-tag">MITHORA MART</span>
              <h1>Mua sắm tiện lợi — Cho cuộc sống thêm đầy đủ</h1>
              <p>
                Thực phẩm khô, đồ uống giải khát, sữa tươi và gia vị thiết yếu mỗi ngày.
              </p>
              <Link to="/products" className="btn-primary">
                Khám phá ngay →
              </Link>
            </div>

            <div className="hero-media">
              <img
                src="/images/hero-cart.jpg"
                alt="Giỏ hàng MITHORA MART"
                className="hero-cart-img"
              />
            </div>
          </section>

          <div className="trust-strip">
            <div className="trust-item">
              <span className="trust-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="8" width="18" height="4" rx="1" fill="#DCEBFA" />
                  <path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
                </svg>
              </span>
              <span>Sản phẩm đa dạng</span>
            </div>
            <div className="trust-item">
              <span className="trust-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 12 12 20l-9-9V4h7l10 8Z" fill="#DCEBFA" />
                  <circle cx="7.5" cy="8.5" r="1" fill="#4C73A6" />
                </svg>
              </span>
              <span>Giá niêm yết chuẩn</span>
            </div>
            <div className="trust-item">
              <span className="trust-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3 4 7v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V7l-8-4Z" fill="#DCEBFA" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </span>
              <span>Thanh toán an toàn</span>
            </div>
            <div className="trust-item">
              <span className="trust-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="6" width="13" height="10" rx="1.5" fill="#DCEBFA" />
                  <path d="M15 9h4l3 3v4h-7V9Z" />
                  <circle cx="7" cy="18" r="2" />
                  <circle cx="18" cy="18" r="2" />
                </svg>
              </span>
              <span>Giao hàng nhanh</span>
            </div>
            <div className="trust-item">
              <span className="trust-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 13a8 8 0 0 1 16 0" />
                  <rect x="3" y="13" width="4" height="6" rx="1.5" fill="#DCEBFA" />
                  <rect x="17" y="13" width="4" height="6" rx="1.5" fill="#DCEBFA" />
                </svg>
              </span>
              <span>Hỗ trợ tận tâm</span>
            </div>
          </div>

          <div className="promo-grid-2">
            <div className="promo-card promo-blue">
              <div>
                <h3>Thực phẩm &amp; Đồ uống thiết yếu</h3>
                <p>Chọn mua nhanh từ danh mục phong phú mỗi ngày</p>
                <Link to="/products?categoryId=2" className="btn-mini">
                  Mua ngay →
                </Link>
              </div>
              <span className="promo-icon-box">
                <CategorySvg name="Đồ uống" />
              </span>
            </div>

            <div className="promo-card promo-ivory">
              <div>
                <h3>Đặt hàng nhanh chóng</h3>
                <p>Tính tổng tiền tự động &amp; lưu đơn hàng ngay</p>
                <Link to="/products" className="btn-mini">
                  Đặt hàng ngay →
                </Link>
              </div>
              <span className="promo-icon-box">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="6" width="13" height="10" rx="1.5" fill="#DCEBFA" />
                  <path d="M15 9h4l3 3v4h-7V9Z" fill="#FFFFFF" />
                  <circle cx="7" cy="18" r="2" fill="#FFFFFF" />
                  <circle cx="18" cy="18" r="2" fill="#FFFFFF" />
                </svg>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="section-header-row">
        <h2 className="section-title" style={{ marginBottom: 0 }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4C73A6" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 8.5h14l-1.1 11a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 8.5Z" fill="#DCEBFA" />
            <path d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7" />
          </svg>
          <span>Sản phẩm nổi bật</span>
        </h2>
        <Link to="/products" className="link-pill">
          Xem tất cả →
        </Link>
      </div>

      <div className="featured-layout">
        <div className="featured-products-row">
          {featuredProducts.map((product) => (
            <div className="product-card" key={product.id}>
              <Link to={`/products/${product.id}`} className="product-thumb">
                <img
                  src={product.imageUrl || "/images/default-product.jpg"}
                  alt={product.name}
                  onError={(e) => {
                    e.currentTarget.src = "/images/default-product.jpg";
                  }}
                />
              </Link>
              <div className="product-meta">
                {product.categoryName && <span className="tag">{product.categoryName}</span>}
                {product.brandName && <span className="tag tag-ivory">{product.brandName}</span>}
              </div>
              <Link to={`/products/${product.id}`} className="product-name product-name-link">
                {product.name}
              </Link>
              <div className="product-price">{`${Number(product.price || 0).toLocaleString("vi-VN")} đ`}</div>
              <Link to={`/products/${product.id}`} className="btn-soft">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="9" cy="20" r="1.5" />
                  <circle cx="17" cy="20" r="1.5" />
                  <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 8H7" />
                </svg>
                <span>Xem chi tiết</span>
              </Link>
            </div>
          ))}
        </div>

        <Link to="/products" className="brand-side-card">
          <svg width="46" height="46" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 8.5h14l-1.1 11a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 8.5Z" fill="#FFFFFF" stroke="#4C73A6" strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M8.5 8.5V6.8a3.5 3.5 0 0 1 7 0v1.7" stroke="#4C73A6" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M12 16.3s-2.5-1.5-2.5-3.1a1.4 1.4 0 0 1 2.5-.9 1.4 1.4 0 0 1 2.5.9c0 1.6-2.5 3.1-2.5 3.1Z" fill="#DCEBFA" stroke="#4C73A6" strokeWidth="1.2" />
          </svg>
          <h3>MITHORA MART</h3>
          <p>Luôn đồng hành cùng bạn!</p>
          <span className="btn-mini">Mua sắm ngay →</span>
        </Link>
      </div>
    </div>
  );
}
