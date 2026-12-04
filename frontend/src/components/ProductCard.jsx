import { useState } from "react";
import { Link } from "react-router-dom";

export default function ProductCard({ product, onAddToCart }) {
  const [quantity, setQuantity] = useState(1);

  const isAvailable = product.status !== false && (product.quantity ?? 0) > 0;

  function handleAdd() {
    const qty = Number(quantity);
    if (qty < 1) return;
    onAddToCart(product, qty);
    setQuantity(1);
  }

  return (
    <div className="product-card">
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
      <div className="product-stock">
        {isAvailable ? `Còn ${product.quantity} sản phẩm` : "Tạm hết hàng"}
      </div>

      <div className="qty-row">
        <label htmlFor={`qty-${product.id}`}>Số lượng:</label>
        <input
          id={`qty-${product.id}`}
          type="number"
          min="1"
          max={product.quantity || 999}
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
          className="qty-input"
          disabled={!isAvailable}
        />
      </div>

      <button
        type="button"
        className="btn-soft"
        onClick={handleAdd}
        disabled={!isAvailable}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="20" r="1.5" />
          <circle cx="17" cy="20" r="1.5" />
          <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 8H7" />
        </svg>
        <span>Thêm vào giỏ</span>
      </button>
    </div>
  );
}
