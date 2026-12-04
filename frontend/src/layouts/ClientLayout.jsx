import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";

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

  function addToCart(product, quantity = 1) {
    const addQty = Math.max(1, Number(quantity) || 1);
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: Number(item.quantity) + addQty }
            : item
        );
      }
      return [...prev, { ...product, quantity: addQty }];
    });
  }

  function updateCartQuantity(productId, newQuantity) {
    if (Number(newQuantity) <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === productId ? { ...item, quantity: Number(newQuantity) } : item
      )
    );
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
