import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { inventoryService } from "../services/inventoryService";

const CART_STORAGE_KEY = "mithora_mart_cart";

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ClientLayout() {
  const [cartItems, setCartItems] = useState(loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }, [cartItems]);

  const cartCount = cartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  /**
   * Giỏ hàng Online hỏi trực tiếp kho (Inventory Service - inventory_db) để lấy tồn kho thực tế.
   * Nếu kho không phản hồi thì dùng tạm số tồn đã tải trước đó, đơn thật vẫn được Order Service kiểm tra lần cuối.
   */
  async function fetchLiveStock(product) {
    try {
      const live = await inventoryService.getByProductId(product.id);
      return Number(live?.quantity ?? 0);
    } catch {
      return Number(product.stock ?? product.quantity ?? 0);
    }
  }

  async function addToCart(product, quantity = 1) {
    const addQty = Math.max(1, Number(quantity) || 1);
    const stock = await fetchLiveStock(product);
    const inCart = Number(cartItems.find((item) => item.id === product.id)?.quantity || 0);
    if (stock <= 0) {
      return { ok: false, message: `"${product.name}" đã hết hàng.` };
    }
    if (inCart + addQty > stock) {
      return {
        ok: false,
        message: `"${product.name}" chỉ còn ${stock} sản phẩm trong kho (giỏ đang có ${inCart}).`,
      };
    }
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, stock, quantity: Number(item.quantity) + addQty }
            : item
        );
      }
      return [...prev, { ...product, stock, quantity: addQty }];
    });
    return { ok: true, message: "" };
  }

  async function updateCartQuantity(productId, newQuantity) {
    const target = Number(newQuantity);
    if (target <= 0) {
      removeFromCart(productId);
      return { ok: true, message: "" };
    }
    const current = cartItems.find((item) => item.id === productId);
    if (current && target > Number(current.quantity)) {
      const stock = await fetchLiveStock(current);
      if (target > stock) {
        setCartItems((prev) =>
          prev.map((item) => (item.id === productId ? { ...item, stock } : item))
        );
        return { ok: false, message: `"${current.name}" chỉ còn ${stock} sản phẩm trong kho.` };
      }
      setCartItems((prev) =>
        prev.map((item) =>
          item.id === productId ? { ...item, stock, quantity: target } : item
        )
      );
      return { ok: true, message: "" };
    }
    setCartItems((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, quantity: target } : item))
    );
    return { ok: true, message: "" };
  }

  function removeFromCart(productId) {
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
  }

  function clearCart() {
    setCartItems([]);
  }

  return (
    <div className="app-shell">
      <Header cartCount={cartCount} />
      <main className="main-content">
        <div className="container">
          <Outlet
            context={{
              cartItems,
              cartCount,
              addToCart,
              updateCartQuantity,
              removeFromCart,
              clearCart,
            }}
          />
        </div>
      </main>
      <Footer />
    </div>
  );
}
