import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { productService } from "../../services/productService";
import { inventoryService } from "../../services/inventoryService";
import { formatCurrency, parseApiError } from "../../utils/formatters";
import { getProductImageUrl } from "../../utils/productImages";
import ProductCard from "../../components/ProductCard";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useOutletContext() || {};

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [addedNotice, setAddedNotice] = useState("");
  const [stockError, setStockError] = useState("");

  useEffect(() => {
    async function loadDetail() {
      try {
        setLoading(true);
        setErrorMessage("");
        setAddedNotice("");
        setStockError("");
        setQuantity(1);
        const [data, liveStock] = await Promise.all([
          productService.getById(id),
          inventoryService.getByProductId(id).catch(() => null),
        ]);
        const merged = {
          ...data,
          quantity: liveStock ? liveStock.quantity : data.quantity,
        };
        setProduct(merged);
        const firstImg = getProductImageUrl(merged);
        setSelectedImage(firstImg);

        if (data.categoryId) {
          const sameCat = await productService.getAll({ categoryId: data.categoryId });
          setRelatedProducts(
            sameCat.filter((item) => String(item.id) !== String(data.id)).slice(0, 4)
          );
        } else {
          setRelatedProducts([]);
        }
      } catch (error) {
        setProduct(null);
        setErrorMessage(parseApiError(error, "Không tìm thấy thông tin sản phẩm.").message);
      } finally {
        setLoading(false);
      }
    }
    loadDetail();
  }, [id]);

  async function handleAddToCart(redirectToCart = false) {
    if (!product || !addToCart) return;
    setAddedNotice("");
    setStockError("");
    const result = await addToCart(product, quantity);
    if (result && result.ok === false) {
      setStockError(result.message);
      return;
    }
    if (redirectToCart) {
      navigate("/cart");
      return;
    }
    setAddedNotice(`Đã thêm ${quantity} x "${product.name}" vào giỏ hàng.`);
  }

  if (loading) {
    return (
      <div className="card-box">
        <p>Đang tải chi tiết sản phẩm...</p>
      </div>
    );
  }

  if (errorMessage || !product) {
    return (
      <div className="card-box">
        <div className="alert-error">{errorMessage || "Sản phẩm không tồn tại."}</div>
        <Link to="/products" className="btn-primary">
          ← Quay lại danh sách sản phẩm
        </Link>
      </div>
    );
  }

  const isAvailable = product.status !== false && (product.quantity ?? 0) > 0;

  return (
    <div>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>/</span>
        <Link to="/products">Sản phẩm</Link>
        {product.categoryId && product.categoryName && (
          <>
            <span>/</span>
            <Link to={`/products?categoryId=${product.categoryId}`}>{product.categoryName}</Link>
          </>
        )}
        <span>/</span>
        <span className="breadcrumb-current">{product.name}</span>
      </nav>

      {stockError && <div className="alert-error">{stockError}</div>}

      {addedNotice && (
        <div className="alert-success" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span>{addedNotice}</span>
          <Link to="/cart" className="link-pill">
            Xem giỏ hàng →
          </Link>
        </div>
      )}

      <section className="product-detail-card">
        <div>
          <div className="product-detail-media">
            <img
              src={selectedImage || getProductImageUrl(product)}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = "/images/default-product.jpg";
              }}
            />
          </div>
          {product.imageUrls && product.imageUrls.length > 1 && (
            <div className="detail-gallery-strip" style={{ marginTop: 10 }}>
              {product.imageUrls.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  className={`detail-thumb-btn ${(selectedImage || product.imageUrl) === url ? "active" : ""}`}
                  onClick={() => setSelectedImage(url)}
                >
                  <img
                    src={url}
                    alt={`${product.name} ${idx + 1}`}
                    onError={(e) => {
                      e.currentTarget.src = "/images/default-product.jpg";
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="product-detail-info">
          <div className="product-meta">
            {product.categoryName && <span className="tag">{product.categoryName}</span>}
            {product.brandName && <span className="tag tag-ivory">{product.brandName}</span>}
            <span className={`status-badge ${isAvailable ? "badge-completed" : "badge-cancelled"}`}>
              {isAvailable ? "Còn hàng" : "Tạm hết hàng"}
            </span>
          </div>

          <h1 className="product-detail-title">{product.name}</h1>

          <div className="product-detail-price">{formatCurrency(product.price)}</div>

          <div className="product-detail-specs">
            <div>
              <strong>Số lượng tồn kho:</strong> {product.quantity ?? 0} sản phẩm
            </div>
            <div>
              <strong>Mã sản phẩm:</strong> #{product.id}
            </div>
          </div>

          <div className="product-detail-desc">
            <h3>Mô tả sản phẩm</h3>
            <p>{product.description || "Chưa có mô tả."}</p>
          </div>

          <div className="product-detail-buy-box">
            <div className="qty-row" style={{ justifyContent: "flex-start", gap: 14 }}>
              <label htmlFor="detail-qty"><strong>Số lượng:</strong></label>
              <div className="stepper">
                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  -
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={() =>
                    setQuantity((q) => Math.min(product.quantity || 999, q + 1))
                  }
                >
                  +
                </button>
              </div>
            </div>

            <div className="product-detail-actions">
              <button
                type="button"
                className="btn-soft"
                style={{ width: "auto", padding: "11px 22px" }}
                disabled={!isAvailable}
                onClick={() => handleAddToCart(false)}
              >
                Thêm vào giỏ hàng
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={!isAvailable}
                onClick={() => handleAddToCart(true)}
              >
                Mua ngay →
              </button>
              <Link to="/products" className="btn-outline">
                ← Xem thêm sản phẩm
              </Link>
            </div>
          </div>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section style={{ marginTop: 28 }}>
          <div className="section-header-row">
            <h2 className="section-title" style={{ marginBottom: 0 }}>
              Sản phẩm cùng danh mục
            </h2>
            <Link to={`/products?categoryId=${product.categoryId}`} className="link-pill">
              Xem thêm →
            </Link>
          </div>
          <div className="product-grid">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onAddToCart={(prod, qty) => addToCart && addToCart(prod, qty)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
