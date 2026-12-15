import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { productService } from "../../services/productService";
import { inventoryService } from "../../services/inventoryService";
import ProductCard from "../../components/ProductCard";

const HERO_SLIDES = [
  {
    id: 1,
    eyebrow: "MITHORA MART",
    title: "TIỆN LỢI MỖI NGÀY",
    subtitle: "Thực phẩm khô, đồ uống, sữa tươi và gia vị chính hãng giao nhanh.",
    ctaText: "MUA NGAY",
    ctaLink: "/products",
    image: "/images/hero-aisle.jpg",
  },
  {
    id: 2,
    eyebrow: "ĐỒ UỐNG & SỮA TƯƠI",
    title: "GIẢI NHIỆT & DINH DƯỠNG",
    subtitle: "Vinamilk, TH true MILK, Coca-Cola, Trà Xanh Không Độ giá tốt mỗi ngày.",
    ctaText: "XEM NGAY",
    ctaLink: "/products?categoryId=2",
    image: "/images/hero-dairy.jpg",
  },
  {
    id: 3,
    eyebrow: "MUA SẮM TRỰC TUYẾN",
    title: "CHUẨN VỊ BỮA CƠM VIỆT",
    subtitle: "Đặt hàng nhanh, thanh toán COD hoặc VietQR tiện lợi tại nhà.",
    ctaText: "KHÁM PHÁ",
    ctaLink: "/products?categoryId=1",
    image: "/images/hero-market.jpg",
  },
];

export default function HomePage() {
  const { addToCart } = useOutletContext() || {};

  const [products, setProducts] = useState([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      productService.getAll(),
      inventoryService.getAll().catch(() => []),
    ])
      .then(([prods, invs]) => {
        if (!active) return;
        const stockMap = new Map(invs.map((inv) => [Number(inv.productId), inv.quantity]));
        const merged = prods
          .filter((p) => p.status !== false)
          .map((p) => ({
            ...p,
            quantity: stockMap.has(Number(p.id)) ? stockMap.get(Number(p.id)) : p.quantity,
          }));
        setProducts(merged);
      })
      .catch(() => {
        if (active) setError("Không thể kết nối đến Product Service (cổng 8081).");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[slideIndex];
  const newestProducts = products.slice(0, 8);
  const popularProducts = products.slice(8, 12);

  return (
    <div className="mt-home-wrap">
      {error && <div className="alert-error">{error}</div>}

      {/* BANNER ẢNH THẬT TOÀN CHIỀU RỘNG */}
      <section className="mt-hero-carousel">
        <img
          src={currentSlide.image}
          alt={currentSlide.title}
          className="mt-hero-bg-photo"
        />
        <div className="mt-hero-scrim" aria-hidden="true" />

        <button
          type="button"
          className="mt-carousel-arrow prev"
          aria-label="Slide trước"
          onClick={() => setSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
        >
          ‹
        </button>

        <div className="mt-hero-overlay-copy">
          <span className="mt-hero-eyebrow">{currentSlide.eyebrow}</span>
          <h1>{currentSlide.title}</h1>
          <p>{currentSlide.subtitle}</p>
          <Link to={currentSlide.ctaLink} className="mt-hero-cta">
            {currentSlide.ctaText}
          </Link>
        </div>

        <button
          type="button"
          className="mt-carousel-arrow next"
          aria-label="Slide tiếp theo"
          onClick={() => setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length)}
        >
          ›
        </button>

        <div className="mt-carousel-dots">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Chọn banner ${idx + 1}`}
              className={`mt-carousel-dot ${idx === slideIndex ? "active" : ""}`}
              onClick={() => setSlideIndex(idx)}
            />
          ))}
        </div>
      </section>

      {/* THANH TIÊU ĐỀ SECTION: SẢN PHẨM MỚI NHẤT */}
      <section className="mt-section">
        <div className="mt-section-bar">
          <h2>SẢN PHẨM MỚI NHẤT</h2>
          <Link to="/products" className="mt-section-more">
            Xem tất cả →
          </Link>
        </div>

        {loading ? (
          <p className="admin-empty-text">Đang tải sản phẩm...</p>
        ) : newestProducts.length === 0 ? (
          <p className="admin-empty-text">Chưa có sản phẩm nào.</p>
        ) : (
          <div className="mt-product-grid-4">
            {newestProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={addToCart}
              />
            ))}
          </div>
        )}
      </section>

      {popularProducts.length > 0 && (
        <section className="mt-section">
          <div className="mt-section-bar">
            <h2>SẢN PHẨM BÁN CHẠY</h2>
            <Link to="/products" className="mt-section-more">
              Xem tất cả →
            </Link>
          </div>

          <div className="mt-product-grid-4">
            {popularProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={addToCart}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
