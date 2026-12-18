import { useState } from "react";
import { Link } from "react-router-dom";
import { getProductImageUrl } from "../utils/productImages";

export default function ProductCard({ product, onAddToCart }) {
  const [justAdded, setJustAdded] = useState(false);
  const [stockMsg, setStockMsg] = useState("");

  const isAvailable = product.status !== false && (product.quantity ?? 0) > 0;

  async function handleAdd() {
    if (!isAvailable || !onAddToCart) return;
    setStockMsg("");
    const result = await onAddToCart(product, 1);
    if (result && result.ok === false) {
      setStockMsg(result.message);
      window.setTimeout(() => setStockMsg(""), 3500);
      return;
    }
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  }

  return (
    <div className="product-card">
      <Link to={`/products/${product.id}`} className="product-thumb">
        <img
          src={getProductImageUrl(product)}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = "/images/default-product.jpg";
          }}
        />
      </Link>

      <div className="product-card-body">
        {product.categoryName && (
          <span className="product-cat-label">{product.categoryName}</span>
        )}

        <Link to={`/products/${product.id}`} className="product-name product-name-link">
          {product.name}
        </Link>

        <div className="product-price-row">
          <div className="product-price">
            {`${Number(product.price || 0).toLocaleString("vi-VN")} đ`}
          </div>
          <span className={`product-stock ${isAvailable ? "" : "out"}`}>
            {isAvailable ? `Còn ${product.quantity}` : "Hết hàng"}
          </span>
        </div>

        <button
          type="button"
          className={`btn-soft ${justAdded ? "added" : ""}`}
          onClick={handleAdd}
          disabled={!isAvailable}
        >
          {justAdded ? "✓ Đã thêm vào giỏ" : "+ Thêm vào giỏ"}
        </button>
        {stockMsg && (
          <div className="alert-error" style={{ marginTop: 8, marginBottom: 0, fontSize: "0.8rem" }}>
            {stockMsg}
          </div>
        )}
      </div>
    </div>
  );
}
