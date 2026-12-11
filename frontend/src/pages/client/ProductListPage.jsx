import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { productService } from "../../services/productService";
import { inventoryService } from "../../services/inventoryService";
import { categoryService } from "../../services/categoryService";
import { orderService } from "../../services/orderService";
import { parseApiError } from "../../utils/formatters";
import ProductCard from "../../components/ProductCard";
import Cart from "../../components/Cart";

export default function ProductListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    cartItems: selectedProducts = [],
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
  } = useOutletContext() || {};

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const selectedCategory = searchParams.get("categoryId") || "";
  const searchKeyword = searchParams.get("search") || "";
  const [customerInfo, setCustomerInfo] = useState({
    customerName: "",
    customerPhone: "",
    shippingAddress: "",
    paymentMethod: "COD",
    notes: "",
  });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [orderError, setOrderError] = useState("");

  useEffect(() => {
    categoryService
      .getAll()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function loadProducts() {
      try {
        setFetching(true);
        setErrorMessage("");
        const params = {};
        if (selectedCategory) params.categoryId = selectedCategory;
        if (searchKeyword.trim()) params.search = searchKeyword.trim();
        const [data, invList] = await Promise.all([
          productService.getAll(params),
          inventoryService.getAll().catch(() => []),
        ]);
        const stockMap = new Map(invList.map((inv) => [inv.productId, inv.quantity]));
        const merged = data.map((p) => ({
          ...p,
          quantity: stockMap.has(p.id) ? stockMap.get(p.id) : p.quantity,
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
  }, [selectedCategory, searchKeyword]);

  function handleCategoryChange(categoryId) {
    const nextParams = {};
    if (categoryId) nextParams.categoryId = categoryId;
    if (searchKeyword.trim()) nextParams.search = searchKeyword.trim();
    setSearchParams(nextParams);
  }

  function handleClearSearch() {
    const nextParams = {};
    if (selectedCategory) nextParams.categoryId = selectedCategory;
    setSearchParams(nextParams);
  }

  function handleAddToCart(product, quantity) {
    setOrderError("");
    if (addToCart) addToCart(product, quantity);
  }

  function handleUpdateQuantity(productId, newQuantity) {
    if (updateCartQuantity) updateCartQuantity(productId, newQuantity);
  }

  function handleRemoveItem(productId) {
    if (removeFromCart) removeFromCart(productId);
  }

  function handleCustomerChange(e) {
    const { name, value } = e.target;
    setCustomerInfo((prev) => ({ ...prev, [name]: value }));
  }

  async function handleCreateOrder() {
    setOrderError("");

    if (selectedProducts.length === 0) {
      setOrderError("Vui lòng chọn sản phẩm!");
      return;
    }

    if (
      !customerInfo.customerName.trim() ||
      !customerInfo.customerPhone.trim() ||
      !customerInfo.shippingAddress.trim()
    ) {
      setOrderError("Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ nhận hàng.");
      return;
    }

    const orderData = {
      customerName: customerInfo.customerName.trim(),
      customerPhone: customerInfo.customerPhone.trim(),
      shippingAddress: customerInfo.shippingAddress.trim(),
      paymentMethod: customerInfo.paymentMethod,
      notes: customerInfo.notes.trim() || null,
      items: selectedProducts.map((product) => ({
        productId: product.id,
        quantity: Number(product.quantity),
      })),
    };

    try {
      setLoading(true);
      const result = await orderService.create(orderData);
      if (clearCart) clearCart();
      navigate("/order-success", { state: { order: result } });
    } catch (error) {
      const parsed = parseApiError(error, "Không thể đặt hàng!");
      const fieldMessages = Object.values(parsed.fieldErrors);
      setOrderError(fieldMessages.length > 0 ? fieldMessages.join("; ") : parsed.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="section-title" style={{ marginBottom: 0 }}>
          Danh sách sản phẩm
        </h1>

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

      <div className="category-chips">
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
      </div>

      {errorMessage && <div className="alert-error">{errorMessage}</div>}

      <div className="shop-layout">
        <div>
          {fetching ? (
            <p>Đang tải danh sách sản phẩm...</p>
          ) : products.length === 0 ? (
            <p>Không tìm thấy sản phẩm phù hợp.</p>
          ) : (
            <div className="product-grid">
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

        <Cart
          selectedProducts={selectedProducts}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          customerInfo={customerInfo}
          onCustomerChange={handleCustomerChange}
          onCreateOrder={handleCreateOrder}
          loading={loading}
          errorMessage={orderError}
        />
      </div>
    </div>
  );
}
