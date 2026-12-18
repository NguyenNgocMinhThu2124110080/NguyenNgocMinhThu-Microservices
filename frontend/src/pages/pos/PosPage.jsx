import { useEffect, useRef, useState } from "react";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import { inventoryService } from "../../services/inventoryService";
import { customerService } from "../../services/customerService";
import { orderService } from "../../services/orderService";
import { paymentDebtService } from "../../services/paymentDebtService";
import { getCurrentUser } from "../../services/authService";
import {
  formatCurrency,
  formatDateTime,
  getOrderStatusInfo,
  parseApiError,
} from "../../utils/formatters";
import { getProductImageUrl } from "../../utils/productImages";

function CategoryRailIcon({ name = "" }) {
  const lower = String(name).toLowerCase();
  if (lower.includes("uống") || lower.includes("nước")) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 8h10l-1 12H8L7 8Z" />
        <path d="M6 8h12M12 8l2-5h3" />
      </svg>
    );
  }
  if (lower.includes("sữa")) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 3h6v3l2.5 3v11a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V9L9 6V3Z" />
        <path d="M8.5 14h7" />
      </svg>
    );
  }
  if (lower.includes("bánh") || lower.includes("kẹo") || lower.includes("snack")) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="6" y="4" width="12" height="16" rx="2" />
        <path d="M9 9h6M9 13h4" />
      </svg>
    );
  }
  if (lower.includes("gia vị") || lower.includes("mắm") || lower.includes("nước chấm")) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 3h4v3l2 3v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l2-3V3Z" />
        <path d="M9 13h6" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9h16l-1.5 9a2 2 0 0 1-2 1.7H7.5a2 2 0 0 1-2-1.7L4 9Z" />
      <path d="M8 9a4 4 0 0 1 8 0" />
    </svg>
  );
}

export default function PosPage() {
  const currentUser = getCurrentUser();
  const formRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recentPosOrders, setRecentPosOrders] = useState([]);
  const [activeView, setActiveView] = useState("cashier");
  const [mobileShowTicket, setMobileShowTicket] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [billItems, setBillItems] = useState([]);
  const [showCustomerBox, setShowCustomerBox] = useState(false);
  const [customerPhone, setCustomerPhone] = useState("0900000000");
  const [customerName, setCustomerName] = useState("Khách lẻ");
  const [matchedCustomer, setMatchedCustomer] = useState(null);
  const [customerMsg, setCustomerMsg] = useState("");

  const [usedPoints, setUsedPoints] = useState(0);
  const [pointsDiscount, setPointsDiscount] = useState(0);
  const [payOption, setPayOption] = useState("CASH"); // CASH | QR | DEBT
  const [cashGiven, setCashGiven] = useState("");
  const [qrUrl, setQrUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receiptOrder, setReceiptOrder] = useState(null);

  async function fetchWorkspaceData() {
    const [prods, cats, invs, orders] = await Promise.all([
      productService.getAll(),
      categoryService.getAll(),
      inventoryService.getAll().catch(() => []),
      orderService.getAll().catch(() => []),
    ]);
    const invMap = new Map(invs.map((inv) => [Number(inv.productId), inv.quantity]));
    const merged = prods
      .filter((p) => p.status !== false)
      .map((p) => ({
        ...p,
        quantity: invMap.has(Number(p.id)) ? invMap.get(Number(p.id)) : p.quantity,
      }));
    const posList = orders
      .filter((o) => o.orderChannel === "POS")
      .sort((a, b) => Number(b.id) - Number(a.id))
      .slice(0, 15);
    return { merged, cats, posList };
  }

  async function loadPosWorkspace() {
    try {
      setLoadingCatalog(true);
      const { merged, cats, posList } = await fetchWorkspaceData();
      setProducts(merged);
      setCategories(cats);
      setRecentPosOrders(posList);
    } catch (error) {
      setErrorMsg(parseApiError(error, "Không thể tải danh mục sản phẩm.").message);
    } finally {
      setLoadingCatalog(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchWorkspaceData()
      .then(({ merged, cats, posList }) => {
        if (!active) return;
        setProducts(merged);
        setCategories(cats);
        setRecentPosOrders(posList);
      })
      .catch((error) => {
        if (active) {
          setErrorMsg(parseApiError(error, "Không thể tải danh mục sản phẩm.").message);
        }
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalCount = billItems.reduce((sum, i) => sum + Number(i.qty || 0), 0);
  const subtotalAmount = billItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0),
    0
  );
  const finalAmount = Math.max(0, subtotalAmount - Number(pointsDiscount || 0));

  const effectiveCashGiven =
    payOption === "DEBT"
      ? Math.min(finalAmount, Math.max(0, Number(cashGiven || 0)))
      : cashGiven === ""
        ? finalAmount
        : Math.max(0, Number(cashGiven) || 0);

  const changeAmount =
    payOption === "CASH" && effectiveCashGiven > finalAmount ? effectiveCashGiven - finalAmount : 0;
  const remainingDebt =
    payOption === "DEBT" || (payOption === "CASH" && effectiveCashGiven < finalAmount)
      ? Math.max(0, finalAmount - effectiveCashGiven)
      : 0;

  const needQr = payOption === "QR" && finalAmount > 0;
  const activeQrUrl = needQr ? qrUrl : "";

  useEffect(() => {
    if (!needQr) return;
    let active = true;
    paymentDebtService
      .getQrPreview(finalAmount, "MITHORA-POS")
      .then((res) => {
        if (active) setQrUrl(res.qrUrl || "");
      })
      .catch(() => {
        if (active) setQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [needQr, finalAmount]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "F9" && activeView === "cashier" && billItems.length > 0 && !submitting) {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeView, billItems.length, submitting]);

  /**
   * POS hỏi trực tiếp kho bên Web (Inventory Service - inventory_db) để lấy tồn kho thực tế
   * ngay lúc thu ngân chọn món. Nếu kho không trả lời được thì dùng tạm số tồn đã tải trước đó.
   */
  async function fetchLiveStock(productId, fallbackStock) {
    try {
      const live = await inventoryService.getByProductId(productId);
      const liveStock = Number(live?.quantity ?? 0);
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, quantity: liveStock } : p))
      );
      return liveStock;
    } catch {
      return Number(fallbackStock ?? 0);
    }
  }

  async function handleAddToBill(product) {
    setErrorMsg("");
    setReceiptOrder(null);
    const stock = await fetchLiveStock(product.id, product.quantity);
    if (stock <= 0) {
      setErrorMsg(`"${product.name}" đã hết hàng.`);
      return;
    }
    setBillItems((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        if (existing.qty + 1 > stock) {
          setErrorMsg(`"${product.name}" chỉ còn ${stock}.`);
          return prev.map((i) => (i.id === product.id ? { ...i, quantity: stock } : i));
        }
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: stock, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { ...product, quantity: stock, qty: 1 }];
    });
  }

  async function handleUpdateBillQty(productId, delta) {
    setErrorMsg("");
    const current = billItems.find((i) => i.id === productId);
    const liveStock =
      delta > 0 && current ? await fetchLiveStock(productId, current.quantity) : null;
    setBillItems((prev) =>
      prev
        .map((item) => {
          if (item.id !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          const stock = liveStock !== null ? liveStock : Number(item.quantity ?? 0);
          if (nextQty > stock) {
            setErrorMsg(`"${item.name}" chỉ còn ${stock}.`);
            return { ...item, quantity: stock };
          }
          return { ...item, quantity: stock, qty: nextQty };
        })
        .filter(Boolean)
    );
  }

  function handleRemoveBillItem(productId) {
    setBillItems((prev) => prev.filter((i) => i.id !== productId));
  }

  function handleResetBill() {
    setBillItems([]);
    setCustomerPhone("0900000000");
    setCustomerName("Khách lẻ");
    setMatchedCustomer(null);
    setCustomerMsg("");
    setShowCustomerBox(false);
    setUsedPoints(0);
    setPointsDiscount(0);
    setCashGiven("");
    setErrorMsg("");
  }

  function handleSelectPayOption(next) {
    setPayOption(next);
    setErrorMsg("");
    if (next === "DEBT") {
      setCashGiven("0");
      setShowCustomerBox(true);
    } else if (cashGiven === "0") {
      setCashGiven("");
    }
  }

  async function handleLookupCustomer() {
    setCustomerMsg("");
    setMatchedCustomer(null);
    setUsedPoints(0);
    setPointsDiscount(0);
    const phone = customerPhone.trim();
    if (!phone || phone === "0900000000") {
      setCustomerName("Khách lẻ");
      setCustomerMsg("Khách vãng lai");
      return;
    }
    try {
      const cust = await customerService.getByPhone(phone);
      setMatchedCustomer(cust);
      setCustomerName(cust.fullName || "Thành viên");
      setCustomerMsg(`${cust.tier} • ${cust.points} điểm`);
    } catch {
      setCustomerMsg("Khách mới (tự lưu SĐT)");
    }
  }

  async function handlePointsChange(rawVal) {
    const pts = Math.max(0, Number(rawVal) || 0);
    setUsedPoints(pts);
    if (!matchedCustomer || pts <= 0) {
      setPointsDiscount(0);
      return;
    }
    try {
      const preview = await customerService.previewRedeem({
        customerId: matchedCustomer.id,
        pointsToUse: pts,
      });
      setPointsDiscount(Number(preview.discountAmount || 0));
    } catch (error) {
      setPointsDiscount(0);
      setErrorMsg(parseApiError(error, "Không thể quy đổi điểm.").message);
    }
  }

  async function handleCheckoutPos(e) {
    e.preventDefault();
    setErrorMsg("");
    if (billItems.length === 0) {
      setErrorMsg("Chưa có sản phẩm trong giỏ.");
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg("Vui lòng nhập tên và SĐT khách.");
      return;
    }
    if (remainingDebt > 0 && customerPhone.trim() === "0900000000") {
      setShowCustomerBox(true);
      setErrorMsg("Ghi công nợ cần nhập SĐT khách thật.");
      return;
    }

    const paidForOrder =
      payOption === "QR" ? finalAmount : Math.min(finalAmount, effectiveCashGiven);
    const backendMethod = payOption === "QR" ? "QR" : "CASH";
    const staffTag = currentUser?.fullName ? `Thu ngân: ${currentUser.fullName}` : "POS";

    try {
      setSubmitting(true);
      const created = await orderService.create({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        shippingAddress: "Mua tại quầy MITHORA MART",
        paymentMethod: backendMethod,
        orderChannel: "POS",
        customerId: matchedCustomer?.id || null,
        usedPoints: matchedCustomer ? Number(usedPoints || 0) : 0,
        paidAmount: paidForOrder,
        notes: staffTag,
        items: billItems.map((it) => ({
          productId: Number(it.id),
          quantity: Number(it.qty),
        })),
      });

      setReceiptOrder({
        ...created,
        cashGiven: effectiveCashGiven,
        changeAmount,
      });
      handleResetBill();
      await loadPosWorkspace();
    } catch (error) {
      setErrorMsg(parseApiError(error, "Thanh toán thất bại.").message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelPosOrder(order) {
    if (!window.confirm(`Hủy hóa đơn #${order.id} và hoàn kho?`)) return;
    setErrorMsg("");
    try {
      await orderService.cancel(order.id, "Hủy tại quầy POS");
      await loadPosWorkspace();
    } catch (error) {
      setErrorMsg(parseApiError(error, "Không thể hủy hóa đơn.").message);
    }
  }

  const filteredProducts = products.filter((p) => {
    const matchCategory = !selectedCategoryId || String(p.categoryId) === String(selectedCategoryId);
    const q = searchTerm.trim().toLowerCase();
    const matchSearch =
      !q ||
      String(p.name || "").toLowerCase().includes(q) ||
      String(p.sku || "").toLowerCase().includes(q);
    return matchCategory && matchSearch;
  });

  const billQtyMap = new Map(billItems.map((i) => [i.id, i.qty]));

  return (
    <div className="pos-shell-inner">
      {activeView === "history" ? (
        <div className="pos-history-wrap">
          <div className="pos-history-header">
            <button type="button" className="btn-primary" onClick={() => setActiveView("cashier")}>
              ← Quầy thu ngân
            </button>
            <button type="button" className="btn-outline" onClick={loadPosWorkspace} disabled={loadingCatalog}>
              {loadingCatalog ? "Đang tải..." : "Làm mới"}
            </button>
          </div>
          {errorMsg && <div className="alert-error">{errorMsg}</div>}
          <section className="admin-card">
            <h2 className="admin-card-title">Hóa đơn tại quầy ({recentPosOrders.length})</h2>
            {recentPosOrders.length === 0 ? (
              <p className="admin-empty-text">Chưa có hóa đơn.</p>
            ) : (
              <div className="table-responsive">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Mã HĐ</th>
                      <th>Khách hàng</th>
                      <th>Thanh toán</th>
                      <th>Tổng tiền</th>
                      <th>Đã thu</th>
                      <th>Trạng thái</th>
                      <th>Thời gian</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPosOrders.map((order) => {
                      const st = getOrderStatusInfo(order.status);
                      const canCancel = order.status !== "COMPLETED" && order.status !== "CANCELLED";
                      return (
                        <tr key={order.id}>
                          <td><strong>#{order.id}</strong></td>
                          <td>
                            <div><strong>{order.customerName}</strong></div>
                            <div className="text-muted-cell">{order.customerPhone}</div>
                          </td>
                          <td><span className="tag tag-ivory">{order.paymentMethod || "CASH"}</span></td>
                          <td><strong style={{ color: "var(--coral-accent)" }}>{formatCurrency(order.finalAmount ?? order.totalAmount)}</strong></td>
                          <td>{formatCurrency(order.paidAmount ?? order.totalAmount)}</td>
                          <td><span className={`status-badge ${st.badgeClass}`}>{st.label}</span></td>
                          <td className="text-muted-cell">{formatDateTime(order.orderDate)}</td>
                          <td>
                            {canCancel ? (
                              <button
                                type="button"
                                className="btn-sm btn-sm-delete"
                                onClick={() => handleCancelPosOrder(order)}
                              >
                                Hủy &amp; Hoàn kho
                              </button>
                            ) : (
                              <span className="text-muted-cell">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className={`pos-workspace ${mobileShowTicket ? "mobile-ticket-open" : ""}`}>
          {/* CỘT TRÁI: DANH MỤC DỌC */}
          <nav className="pos-cat-rail" aria-label="Danh mục sản phẩm">
            <div className="pos-cat-rail-list">
              <button
                type="button"
                className={`pos-cat-rail-btn ${selectedCategoryId === "" ? "active" : ""}`}
                onClick={() => setSelectedCategoryId("")}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
                  <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
                  <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
                  <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
                  <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
                </svg>
                <span>Tất cả</span>
              </button>

              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`pos-cat-rail-btn ${String(selectedCategoryId) === String(cat.id) ? "active" : ""}`}
                  onClick={() => setSelectedCategoryId(String(cat.id))}
                >
                  <CategoryRailIcon name={cat.name} />
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`pos-loyalty-rail-card ${showCustomerBox || matchedCustomer ? "active" : ""}`}
              onClick={() => {
                setShowCustomerBox((v) => !v);
                setMobileShowTicket(true);
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="8" width="18" height="4" rx="1" />
                <path d="M12 8v13" />
                <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
                <path d="M7.5 8a2.5 2.5 0 0 1 0-5C9 3 12 8 12 8s3-5 4.5-5a2.5 2.5 0 0 1 0 5" />
              </svg>
              <strong>Khách hàng</strong>
              <small>{matchedCustomer ? `${matchedCustomer.points} điểm` : "Tích điểm"}</small>
            </button>
          </nav>

          {/* CỘT GIỮA: TÌM KIẾM + LƯỚI SẢN PHẨM */}
          <section className="pos-catalog-pane">
            <div className="pos-search-bar-row">
              <div className="pos-search-box">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  type="text"
                  placeholder="Tìm sản phẩm hoặc SKU..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="pos-tool-icon-btn"
                title="Lịch sử hóa đơn quầy"
                onClick={() => setActiveView("history")}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 3h16v18l-2.5-1.5L15 21l-3-1.5L9 21l-2.5-1.5L4 21V3Z" />
                  <path d="M8 8h8M8 12h8M8 16h5" />
                </svg>
                <span className="pos-tool-count">{recentPosOrders.length}</span>
              </button>

              <button
                type="button"
                className="pos-tool-icon-btn"
                title="Đồng bộ tồn kho"
                onClick={loadPosWorkspace}
                disabled={loadingCatalog}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <polyline points="21 3 21 9 15 9" />
                </svg>
              </button>
            </div>

            <div className="pos-grid-surface">
              {loadingCatalog ? (
                <p className="admin-empty-text">Đang tải...</p>
              ) : filteredProducts.length === 0 ? (
                <p className="admin-empty-text">Không tìm thấy sản phẩm.</p>
              ) : (
                <div className="pos-product-grid">
                  {filteredProducts.map((p) => {
                    const stock = Number(p.quantity ?? 0);
                    const picked = billQtyMap.get(p.id) || 0;
                    return (
                      <div
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        className={`pos-product-tile ${stock <= 0 ? "out-of-stock" : ""} ${picked > 0 ? "selected" : ""}`}
                        onClick={() => handleAddToBill(p)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleAddToBill(p);
                          }
                        }}
                      >
                        <div className="pos-tile-media">
                          <img
                            src={getProductImageUrl(p)}
                            alt={p.name}
                            onError={(e) => {
                              e.currentTarget.src = "/images/default-product.jpg";
                            }}
                          />
                          {picked > 0 && <span className="pos-picked-badge">{picked}</span>}
                          <span className={`pos-stock-pill ${stock <= 10 ? "low" : ""}`}>
                            {stock <= 0 ? "Hết" : `Còn ${stock}`}
                          </span>
                        </div>

                        <div className="pos-tile-body">
                          <div className="pos-tile-name">{p.name}</div>
                          <div className="pos-tile-bottom">
                            <span className="pos-tile-price">{formatCurrency(p.price)}</span>
                            <span className="pos-tile-add-circle" aria-hidden="true">+</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              className="pos-mobile-pay-bar"
              onClick={() => setMobileShowTicket(true)}
            >
              <span className="pos-mobile-pay-count">{totalCount}</span>
              <span>Giỏ hàng &amp; Thanh toán</span>
              <strong>{formatCurrency(finalAmount)}</strong>
            </button>
          </section>

          {/* CỘT PHẢI: GIỎ HÀNG & THANH TOÁN */}
          <aside className="pos-cart-pane">
            <div className="pos-cart-head">
              <button
                type="button"
                className="pos-ticket-back-mobile"
                onClick={() => setMobileShowTicket(false)}
              >
                ← Món
              </button>

              <div className="pos-cart-title-row">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="20" r="1.5" />
                  <circle cx="17" cy="20" r="1.5" />
                  <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.1L21 8H7" />
                </svg>
                <strong>Giỏ hàng</strong>
                <span className="pos-cart-subcount">({totalCount} sp)</span>
              </div>

              <button
                type="button"
                className="pos-trash-btn"
                title="Xóa giỏ hàng"
                onClick={handleResetBill}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              </button>
            </div>

            {errorMsg && <div className="alert-error" style={{ margin: "8px 16px 0" }}>{errorMsg}</div>}

            {receiptOrder && (
              <div className="pos-receipt-box" style={{ margin: "10px 16px 0" }}>
                <div className="pos-receipt-head">
                  <strong>✓ Đã xuất HĐ #{receiptOrder.id}</strong>
                  <span>{formatCurrency(receiptOrder.finalAmount)}</span>
                </div>
                <div className="pos-receipt-meta">
                  Thu: {formatCurrency(receiptOrder.paidAmount)} • Thối: {formatCurrency(receiptOrder.changeAmount)}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <button type="button" className="btn-outline" style={{ padding: "4px 10px", fontSize: "0.8rem" }} onClick={() => window.print()}>
                    In bill
                  </button>
                  <button type="button" className="btn-soft" style={{ width: "auto", padding: "4px 10px", fontSize: "0.8rem" }} onClick={() => setReceiptOrder(null)}>
                    Đóng
                  </button>
                </div>
              </div>
            )}

            <div className="pos-cart-items">
              {billItems.length === 0 ? (
                <div className="pos-bill-empty">Chạm sản phẩm để thêm vào giỏ</div>
              ) : (
                billItems.map((item) => (
                  <div key={item.id} className="pos-cart-row">
                    <img
                      src={getProductImageUrl(item)}
                      alt={item.name}
                      className="pos-cart-thumb"
                      onError={(e) => {
                        e.currentTarget.src = "/images/default-product.jpg";
                      }}
                    />

                    <div className="pos-cart-row-info">
                      <div className="pos-cart-row-name">{item.name}</div>
                      <div className="pos-cart-row-price">{formatCurrency(item.price)}</div>
                    </div>

                    <div className="stepper pos-mini-stepper">
                      <button type="button" onClick={() => handleUpdateBillQty(item.id, -1)}>-</button>
                      <span>{item.qty}</span>
                      <button type="button" onClick={() => handleUpdateBillQty(item.id, 1)}>+</button>
                    </div>

                    <div className="pos-cart-row-sum">
                      {formatCurrency(Number(item.price) * item.qty)}
                    </div>

                    <button
                      type="button"
                      className="pos-row-remove"
                      aria-label={`Xóa ${item.name}`}
                      onClick={() => handleRemoveBillItem(item.id)}
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>

            <form ref={formRef} onSubmit={handleCheckoutPos} className="pos-cart-footer">
              <div className="pos-summary-line">
                <span>Tạm tính</span>
                <strong>{formatCurrency(subtotalAmount)}</strong>
              </div>

              <div className="pos-customer-bar">
                <button
                  type="button"
                  className="pos-customer-toggle"
                  onClick={() => setShowCustomerBox((v) => !v)}
                >
                  <span>Khách: <strong>{customerName}</strong></span>
                  <span className="pos-link-mini">{showCustomerBox ? "Thu gọn" : "Đổi KH"}</span>
                </button>
              </div>

              {showCustomerBox && (
                <div className="pos-customer-inline">
                  <div className="pos-customer-inputs">
                    <input
                      type="text"
                      placeholder="SĐT khách..."
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                    />
                    <button type="button" className="btn-outline" onClick={handleLookupCustomer}>
                      Tìm
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Tên khách hàng"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                  {matchedCustomer && matchedCustomer.points > 0 && (
                    <div className="pos-points-inline">
                      <span>Điểm ({matchedCustomer.points}):</span>
                      <input
                        type="number"
                        min="0"
                        max={matchedCustomer.points}
                        value={usedPoints}
                        onChange={(e) => handlePointsChange(e.target.value)}
                      />
                    </div>
                  )}
                  {customerMsg && <div className="pos-customer-note">{customerMsg}</div>}
                </div>
              )}

              {pointsDiscount > 0 && (
                <div className="pos-summary-line discount">
                  <span>Giảm điểm</span>
                  <strong>-{formatCurrency(pointsDiscount)}</strong>
                </div>
              )}

              <div className="pos-grand-total-row">
                <span>Tổng cộng</span>
                <strong>{formatCurrency(finalAmount)}</strong>
              </div>

              <div className="pos-pay-methods">
                <button
                  type="button"
                  className={`pos-pay-card ${payOption === "CASH" ? "active" : ""}`}
                  onClick={() => handleSelectPayOption("CASH")}
                >
                  {payOption === "CASH" && <span className="pos-pay-check">✓</span>}
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="6" width="20" height="12" rx="2" />
                    <circle cx="12" cy="12" r="2.5" />
                  </svg>
                  <span>Tiền mặt</span>
                </button>

                <button
                  type="button"
                  className={`pos-pay-card ${payOption === "QR" ? "active" : ""}`}
                  onClick={() => handleSelectPayOption("QR")}
                >
                  {payOption === "QR" && <span className="pos-pay-check">✓</span>}
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h3" />
                  </svg>
                  <span>Chuyển khoản</span>
                </button>

                <button
                  type="button"
                  className={`pos-pay-card ${payOption === "DEBT" ? "active" : ""}`}
                  onClick={() => handleSelectPayOption("DEBT")}
                >
                  {payOption === "DEBT" && <span className="pos-pay-check">✓</span>}
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                  <span>Ghi nợ</span>
                </button>
              </div>

              {payOption === "CASH" && billItems.length > 0 && (
                <div className="pos-cash-strip">
                  <div className="pos-cash-row">
                    <input
                      type="number"
                      min="0"
                      placeholder={`Khách đưa (${finalAmount})`}
                      value={cashGiven}
                      onChange={(e) => setCashGiven(e.target.value)}
                    />
                    <span className="pos-change-pill">
                      {remainingDebt > 0
                        ? `Nợ ${formatCurrency(remainingDebt)}`
                        : `Thối ${formatCurrency(changeAmount)}`}
                    </span>
                  </div>
                  <div className="pos-quick-cash">
                    <button type="button" className="chip" onClick={() => setCashGiven(String(finalAmount))}>
                      Đủ
                    </button>
                    {[50000, 100000, 200000, 500000].map((v) => (
                      <button key={v} type="button" className="chip" onClick={() => setCashGiven(String(v))}>
                        {v / 1000}k
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeQrUrl && (
                <div className="pos-qr-inline">
                  <img src={activeQrUrl} alt="VietQR" />
                  <span>Quét VietQR {formatCurrency(finalAmount)}</span>
                </div>
              )}

              {payOption === "DEBT" && billItems.length > 0 && (
                <div className="pos-debt-inline">
                  <span>Ghi công nợ: <strong>{formatCurrency(remainingDebt)}</strong></span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Trả trước (0)"
                    value={cashGiven}
                    onChange={(e) => setCashGiven(e.target.value)}
                  />
                </div>
              )}

              <button
                type="submit"
                className="pos-checkout-btn"
                disabled={submitting || billItems.length === 0}
              >
                {submitting ? "Đang xử lý..." : "✓ Thanh toán (F9)"}
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
