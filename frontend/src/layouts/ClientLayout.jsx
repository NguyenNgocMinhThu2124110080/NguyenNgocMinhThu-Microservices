import { useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";

export default function ClientLayout() {
  const [cartCount, setCartCount] = useState(0);

  return (
    <div className="app-shell">
      <Header cartCount={cartCount} />
      <main className="main-content">
        <div className="container">
          <Outlet context={{ setCartCount }} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
