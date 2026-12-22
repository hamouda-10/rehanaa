import React, { useMemo, useState } from "react";
import { Check, Copy, Minus, Plus, Trash2, X } from "lucide-react";
import {
  BottleSize,
  EGYPT_GOVERNORATES,
  FREE_SHIPPING_THRESHOLD,
  getCellBgPosition,
  PAYMENT_METHODS,
  PaymentMethodId,
  Product,
  PRODUCTS,
  PROMO_CODES,
  SHEETS,
} from "../data/catalog";
import { formatEGP, getSizeLabel, getSizePrice } from "../utils/format";

export interface CartItem {
  productId: number;
  size: BottleSize;
  quantity: number;
}

export interface SavedOrder {
  orderNumber: string;
  dateLabel: string;
  items: {
    name: string;
    size: BottleSize;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  governorate: string;
  address: string;
  customerName: string;
  phone: string;
  paymentTitle: string;
  paymentDetail: string;
  giftNote?: string;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  orders: SavedOrder[];
  onUpdateQty: (productId: number, size: BottleSize, delta: number) => void;
  onRemoveItem: (productId: number, size: BottleSize) => void;
  onQuickAddProduct: (product: Product, size: BottleSize) => void;
  onOpenProduct: (product: Product) => void;
  onCompleteOrder: (order: SavedOrder) => void;
}

type DrawerView = "cart" | "orders";
type CheckoutStep = "bag" | "shipping" | "payment" | "done";

const WALLET_PROVIDERS = ["فودافون كاش", "أورنج كاش", "إي آند كاش", "WE Pay"];
const INSTALLMENT_PROVIDERS = ["فاليو (valU)", "سهولة (Souhoola)", "سيمبل (Sympl)"];
const INSTALLMENT_MONTHS = [3, 6, 12];

export function CartDrawer({
  isOpen,
  onClose,
  cart,
  orders,
  onUpdateQty,
  onRemoveItem,
  onQuickAddProduct,
  onOpenProduct,
  onCompleteOrder,
}: CartDrawerProps) {
  const [drawerView, setDrawerView] = useState<DrawerView>("cart");
  const [step, setStep] = useState<CheckoutStep>("bag");

  // Promo state
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  // Shipping form state
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [governorate, setGovernorate] = useState(EGYPT_GOVERNORATES[0].name);
  const [area, setArea] = useState("");
  const [street, setStreet] = useState("");
  const [giftNote, setGiftNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("cod");
  const [instapayRef, setInstapayRef] = useState("");
  const [walletProvider, setWalletProvider] = useState(WALLET_PROVIDERS[0]);
  const [walletSender, setWalletSender] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [installmentProvider, setInstallmentProvider] = useState(INSTALLMENT_PROVIDERS[0]);
  const [installmentMonths, setInstallmentMonths] = useState(6);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Confirmed order state
  const [confirmedOrder, setConfirmedOrder] = useState<SavedOrder | null>(null);

  const enrichedCart = useMemo(() => {
    return cart
      .map((item) => {
        const product = PRODUCTS.find((p) => p.id === item.productId);
        if (!product) return null;
        const unitPrice = getSizePrice(product.price, item.size);
        return {
          ...item,
          product,
          unitPrice,
          lineTotal: unitPrice * item.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart]);

  const subtotal = enrichedCart.reduce((acc, item) => acc + item.lineTotal, 0);
  const promoObj = appliedPromo ? PROMO_CODES[appliedPromo] : null;
  const discount = promoObj ? Math.round((subtotal * promoObj.discount) / 10) * 10 : 0;
  const afterDiscount = Math.max(0, subtotal - discount);

  const govObj =
    EGYPT_GOVERNORATES.find((g) => g.name === governorate) ?? EGYPT_GOVERNORATES[0];
  const qualifiesFreeShipping = afterDiscount >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = enrichedCart.length === 0 ? 0 : qualifiesFreeShipping ? 0 : govObj.fee;
  const grandTotal = afterDiscount + shippingFee;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount);
  const freeProgress = Math.min(100, (afterDiscount / FREE_SHIPPING_THRESHOLD) * 100);

  // Same-family upsells
  const upsellProducts = useMemo(() => {
    const inCartIds = new Set(cart.map((c) => c.productId));
    const families = new Set(enrichedCart.map((c) => c.product.family));
    const sameFamily = PRODUCTS.filter(
      (p) => !inCartIds.has(p.id) && (families.size === 0 || families.has(p.family))
    );
    const fallback = PRODUCTS.filter((p) => !inCartIds.has(p.id));
    return (sameFamily.length >= 2 ? sameFamily : fallback).slice(0, 3);
  }, [cart, enrichedCart]);

  if (!isOpen) return null;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    const matched = PROMO_CODES[code] || PROMO_CODES[promoInput.trim()];
    if (matched) {
      setAppliedPromo(PROMO_CODES[code] ? code : promoInput.trim());
      setPromoMessage(`تم تطبيق الكود: ${matched.label}`);
    } else {
      setAppliedPromo(null);
      setPromoMessage("كود الخصم غير صحيح. جرّب RAYHANA10 أو EID15");
    }
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleGoToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (customerName.trim().length < 3) {
      setFormError("يرجى إدخال الاسم بالكامل.");
      return;
    }
    const cleanPhone = phone.replace(/\s+/g, "");
    if (!/^01[0125]\d{8}$/.test(cleanPhone)) {
      setFormError("يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).");
      return;
    }
    if (!area.trim() || !street.trim()) {
      setFormError("يرجى استكمال المنطقة والعنوان التفصيلي.");
      return;
    }
    setStep("payment");
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let paymentDetail = "دفع نقدي للمندوب عند الاستلام";
    if (paymentMethod === "instapay") {
      if (!instapayRef.trim()) {
        setFormError("يرجى إدخال رقم العملية أو اسم الحساب المحوِّل على إنستاباي.");
        return;
      }
      paymentDetail = `تحويل إنستاباي — مرجع: ${instapayRef.trim()}`;
    } else if (paymentMethod === "wallet") {
      const cleanSender = walletSender.replace(/\s+/g, "");
      if (!/^01[0125]\d{8}$/.test(cleanSender)) {
        setFormError("يرجى إدخال رقم المحفظة المحوّل منها بشكل صحيح.");
        return;
      }
      paymentDetail = `${walletProvider} — من رقم ${cleanSender}`;
    } else if (paymentMethod === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      if (digits.length < 14 || !cardName.trim() || !cardExpiry.trim() || cardCvv.length < 3) {
        setFormError("يرجى استكمال بيانات البطاقة البنكية أو بطاقة ميزة.");
        return;
      }
      paymentDetail = `بطاقة تنتهي بـ ${digits.slice(-4)}`;
    } else if (paymentMethod === "installments") {
      const monthly = Math.ceil(grandTotal / installmentMonths);
      paymentDetail = `${installmentProvider} — ${installmentMonths} أقساط (${formatEGP(monthly)} شهرياً)`;
    }

    const paymentObj =
      PAYMENT_METHODS.find((m) => m.id === paymentMethod) ?? PAYMENT_METHODS[0];
    const orderNumber = `RYH-${Math.floor(10000 + Math.random() * 89999)}`;
    const dateLabel = new Intl.DateTimeFormat("ar-EG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());

    const newOrder: SavedOrder = {
      orderNumber,
      dateLabel,
      items: enrichedCart.map((i) => ({
        name: i.product.name,
        size: i.size,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      })),
      subtotal,
      discount,
      shippingFee,
      total: grandTotal,
      governorate,
      address: `${area.trim()}، ${street.trim()}`,
      customerName: customerName.trim(),
      phone: phone.replace(/\s+/g, ""),
      paymentTitle: paymentObj.title,
      paymentDetail,
      giftNote: giftNote.trim() || undefined,
    };

    setConfirmedOrder(newOrder);
    onCompleteOrder(newOrder);
    setStep("done");
  };

  const resetAndClose = () => {
    if (step === "done") {
      setStep("bag");
      setConfirmedOrder(null);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="سلة التسوق وإتمام الطلب"
    >
      {/* Flat backdrop */}
      <div
        className="drawer-overlay-enter fixed inset-0 bg-[rgba(36,27,21,0.34)]"
        onClick={resetAndClose}
      />

      {/* Drawer panel (anchors on left edge in RTL via justify-end) */}
      <aside className="drawer-panel-enter relative z-10 w-full max-w-[500px] h-full bg-[var(--page)] text-[var(--ink)] flex flex-col border-r border-[rgba(36,27,21,0.22)]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[rgba(36,27,21,0.18)]">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => {
                setDrawerView("cart");
                if (step === "done") setStep("bag");
              }}
              className={`font-ruqaa text-[24px] leading-none pb-1 border-b transition-colors whitespace-nowrap ${
                drawerView === "cart"
                  ? "text-[var(--display)] border-[var(--display)]"
                  : "text-[rgba(36,27,21,0.45)] border-transparent hover:text-[var(--ink)]"
              }`}
            >
              السلة ({cart.reduce((s, c) => s + c.quantity, 0)})
            </button>
            <button
              type="button"
              onClick={() => setDrawerView("orders")}
              className={`font-ui text-[14px] font-medium pb-1 border-b transition-colors whitespace-nowrap ${
                drawerView === "orders"
                  ? "text-[var(--display)] border-[var(--display)]"
                  : "text-[rgba(36,27,21,0.5)] border-transparent hover:text-[var(--ink)]"
              }`}
            >
              طلباتي ({orders.length})
            </button>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="إغلاق السلة"
            className="p-2 text-[var(--ink)] hover:text-[var(--display)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="editorial-scroll flex-1 overflow-y-auto px-6 py-5">
          {drawerView === "orders" ? (
            orders.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <p className="font-ruqaa text-[28px] text-[var(--display)]">
                  لا توجد طلبات سابقة
                </p>
                <p className="text-[14px] text-[rgba(36,27,21,0.68)]">
                  عند إتمام أول طلب من ريحانه سيظهر هنا رقم الطلب وكافة التفاصيل.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {orders.map((order) => (
                  <div
                    key={order.orderNumber}
                    className="border-b border-[rgba(36,27,21,0.18)] pb-5 space-y-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-ui font-semibold text-[15px] tabular-nums text-[var(--display)]">
                        {order.orderNumber}
                      </span>
                      <span className="text-[12px] text-[rgba(36,27,21,0.6)]">
                        {order.dateLabel}
                      </span>
                    </div>
                    <ul className="space-y-1 text-[13px]">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between gap-2">
                          <span>
                            {item.name} · {getSizeLabel(item.size)} × {item.quantity}
                          </span>
                          <span className="tabular-nums whitespace-nowrap">
                            {formatEGP(item.unitPrice * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-2 flex justify-between text-[13px] text-[rgba(36,27,21,0.72)]">
                      <span>{order.paymentTitle}</span>
                      <span className="font-ruqaa text-[20px] text-[var(--ink)] tabular-nums">
                        {formatEGP(order.total)}
                      </span>
                    </div>
                    <p className="text-[12px] text-[rgba(36,27,21,0.6)]">
                      {order.governorate} — {order.address}
                    </p>
                  </div>
                ))}
              </div>
            )
          ) : step === "done" && confirmedOrder ? (
            <div className="py-6 space-y-6">
              <div className="text-center space-y-2 pb-5 border-b border-[rgba(36,27,21,0.2)]">
                <div className="w-12 h-12 mx-auto rounded-full border border-[var(--display)] flex items-center justify-center text-[var(--display)]">
                  <Check className="w-6 h-6" />
                </div>
                <h2 className="font-ruqaa text-[34px] text-[var(--display)] leading-tight">
                  شكراً لاختيارك ريحانه
                </h2>
                <p className="text-[14px] text-[rgba(36,27,21,0.75)]">
                  تم استلام طلبك رقم{" "}
                  <strong className="tabular-nums text-[var(--ink)]">
                    {confirmedOrder.orderNumber}
                  </strong>{" "}
                  بنجاح.
                </p>
              </div>

              <div className="space-y-2.5 text-[14px]">
                <div className="flex justify-between">
                  <span className="text-[rgba(36,27,21,0.65)]">الاسم</span>
                  <span>{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[rgba(36,27,21,0.65)]">رقم الهاتف</span>
                  <span className="tabular-nums" dir="ltr">
                    {confirmedOrder.phone}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[rgba(36,27,21,0.65)] shrink-0">العنوان</span>
                  <span className="text-left">
                    {confirmedOrder.governorate}، {confirmedOrder.address}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[rgba(36,27,21,0.65)] shrink-0">طريقة الدفع</span>
                  <span className="text-left">{confirmedOrder.paymentTitle}</span>
                </div>
                <p className="text-[12px] text-[rgba(36,27,21,0.62)] pt-1">
                  {confirmedOrder.paymentDetail}
                </p>
              </div>

              <div className="border-t border-[rgba(36,27,21,0.18)] pt-4 space-y-2">
                {confirmedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-[13px]">
                    <span>
                      {item.name} ({getSizeLabel(item.size)} × {item.quantity})
                    </span>
                    <span className="tabular-nums whitespace-nowrap">
                      {formatEGP(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="border-t border-[rgba(36,27,21,0.18)] pt-3 mt-3 flex justify-between items-baseline">
                  <span className="text-[14px] font-medium">الإجمالي النهائي</span>
                  <span className="font-ruqaa text-[26px] text-[var(--display)] tabular-nums">
                    {formatEGP(confirmedOrder.total)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep("bag");
                  onClose();
                }}
                className="w-full h-12 rounded-full bg-[var(--display)] text-[var(--page)] text-[14px] font-medium transition-opacity hover:opacity-90"
              >
                متابعة التسوق
              </button>
            </div>
          ) : step === "shipping" ? (
            <form id="rayhana-shipping-form" onSubmit={handleGoToPayment} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[rgba(36,27,21,0.16)]">
                <h2 className="font-ruqaa text-[26px] text-[var(--display)] leading-none">
                  بيانات التوصيل
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setStep("bag");
                  }}
                  className="text-[13px] underline text-[rgba(36,27,21,0.7)] hover:text-[var(--ink)]"
                >
                  رجوع للسلة
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[13px] text-[rgba(36,27,21,0.8)]">
                  الاسم بالكامل
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: أحمد محمود"
                  className="w-full h-11 px-3.5 bg-transparent border border-[rgba(36,27,21,0.35)] text-[14px] focus:border-[var(--display)] outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[13px] text-[rgba(36,27,21,0.8)]">
                  رقم الموبايل المصري
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01012345678"
                  className="w-full h-11 px-3.5 bg-transparent border border-[rgba(36,27,21,0.35)] text-[14px] text-right tabular-nums focus:border-[var(--display)] outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[13px] text-[rgba(36,27,21,0.8)]">
                  المحافظة
                </label>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full h-11 px-3 bg-[var(--page)] border border-[rgba(36,27,21,0.35)] text-[14px] focus:border-[var(--display)] outline-none"
                >
                  {EGYPT_GOVERNORATES.map((g) => (
                    <option key={g.name} value={g.name}>
                      {g.name} — {qualifiesFreeShipping ? "شحن مجاني" : formatEGP(g.fee)} ({g.eta})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[13px] text-[rgba(36,27,21,0.8)]">
                  الحي أو المنطقة
                </label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="مثال: المعادي / التجمع الخامس / سموحة"
                  className="w-full h-11 px-3.5 bg-transparent border border-[rgba(36,27,21,0.35)] text-[14px] focus:border-[var(--display)] outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[13px] text-[rgba(36,27,21,0.8)]">
                  العنوان بالتفصيل
                </label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="اسم الشارع، رقم العمارة، الدور، الشقة"
                  className="w-full h-11 px-3.5 bg-transparent border border-[rgba(36,27,21,0.35)] text-[14px] focus:border-[var(--display)] outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[13px] text-[rgba(36,27,21,0.8)]">
                  رسالة إهداء على البطاقة (اختياري)
                </label>
                <textarea
                  rows={2}
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  placeholder="اكتب إهداءً قصيراً نخطّه على بطاقة ورقية مرفقة بالطلب..."
                  className="w-full p-3 bg-transparent border border-[rgba(36,27,21,0.35)] text-[14px] focus:border-[var(--display)] outline-none resize-none"
                />
              </div>

              {formError && (
                <p className="text-[13px] text-[var(--display)] font-medium">
                  {formError}
                </p>
              )}
            </form>
          ) : step === "payment" ? (
            <form id="rayhana-payment-form" onSubmit={handlePlaceOrder} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[rgba(36,27,21,0.16)]">
                <h2 className="font-ruqaa text-[26px] text-[var(--display)] leading-none">
                  خيارات الدفع المحلية
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setStep("shipping");
                  }}
                  className="text-[13px] underline text-[rgba(36,27,21,0.7)] hover:text-[var(--ink)]"
                >
                  تعديل العنوان
                </button>
              </div>

              <div className="space-y-2.5">
                {PAYMENT_METHODS.map((m) => {
                  const active = paymentMethod === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`border transition-colors ${
                        active
                          ? "border-[var(--display)] bg-[rgba(230,208,200,0.32)]"
                          : "border-[rgba(36,27,21,0.24)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod(m.id);
                          setFormError(null);
                        }}
                        className="w-full flex items-center justify-between px-4 py-3.5 text-right"
                      >
                        <div>
                          <div className="font-medium text-[14px] text-[var(--ink)]">
                            {m.title}
                          </div>
                          <div className="text-[12px] text-[rgba(36,27,21,0.65)] mt-0.5">
                            {m.subtitle}
                          </div>
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                            active ? "border-[var(--display)]" : "border-[rgba(36,27,21,0.45)]"
                          }`}
                        >
                          {active && (
                            <span className="w-2 h-2 rounded-full bg-[var(--display)]" />
                          )}
                        </span>
                      </button>

                      {/* Contextual fields for selected local Egyptian method */}
                      {active && m.id === "cod" && (
                        <div className="px-4 pb-4 text-[12px] text-[rgba(36,27,21,0.75)] leading-relaxed border-t border-[rgba(36,27,21,0.12)] pt-3">
                          تُدفع قيمة الطلب نقداً ({formatEGP(grandTotal)}) للمندوب عند
                          الاستلام، مع إمكانية تجربة عينة ٢ مل المرفقة قبل فتح الزجاجة.
                        </div>
                      )}

                      {active && m.id === "instapay" && (
                        <div className="px-4 pb-4 space-y-3 border-t border-[rgba(36,27,21,0.12)] pt-3">
                          <div className="flex items-center justify-between gap-2 text-[13px] border border-[rgba(36,27,21,0.22)] px-3 py-2 bg-[var(--page)]">
                            <span className="tabular-nums font-medium" dir="ltr">
                              rayhana@instapay
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy("ipa", "rayhana@instapay")}
                              className="flex items-center gap-1 text-[12px] text-[var(--display)]"
                            >
                              {copiedKey === "ipa" ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> تم النسخ
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" /> نسخ
                                </>
                              )}
                            </button>
                          </div>
                          <p className="text-[12px] text-[rgba(36,27,21,0.7)]">
                            حوّل مبلغ {formatEGP(grandTotal)} ثم اكتب الرقم المرجعي
                            للعملية لتأكيد طلبك فوراً.
                          </p>
                          <input
                            type="text"
                            value={instapayRef}
                            onChange={(e) => setInstapayRef(e.target.value)}
                            placeholder="الرقم المرجعي أو اسم الحساب المحوّل"
                            className="w-full h-10 px-3 bg-[var(--page)] border border-[rgba(36,27,21,0.3)] text-[13px] outline-none focus:border-[var(--display)]"
                          />
                        </div>
                      )}

                      {active && m.id === "wallet" && (
                        <div className="px-4 pb-4 space-y-3 border-t border-[rgba(36,27,21,0.12)] pt-3">
                          <div className="flex flex-wrap gap-2">
                            {WALLET_PROVIDERS.map((wp) => (
                              <button
                                key={wp}
                                type="button"
                                onClick={() => setWalletProvider(wp)}
                                className={`px-3 py-1.5 text-[12px] rounded-full border transition-colors ${
                                  walletProvider === wp
                                    ? "border-[var(--display)] bg-[var(--display)] text-[var(--page)]"
                                    : "border-[rgba(36,27,21,0.3)] text-[var(--ink)]"
                                }`}
                              >
                                {wp}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[13px] border border-[rgba(36,27,21,0.22)] px-3 py-2 bg-[var(--page)]">
                            <span className="tabular-nums font-medium" dir="ltr">
                              0102 450 8810
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy("wallet", "01024508810")}
                              className="flex items-center gap-1 text-[12px] text-[var(--display)]"
                            >
                              {copiedKey === "wallet" ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> تم النسخ
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" /> نسخ الرقم
                                </>
                              )}
                            </button>
                          </div>
                          <input
                            type="tel"
                            dir="ltr"
                            value={walletSender}
                            onChange={(e) => setWalletSender(e.target.value)}
                            placeholder="رقم المحفظة المحوّل منها (010...)"
                            className="w-full h-10 px-3 bg-[var(--page)] border border-[rgba(36,27,21,0.3)] text-[13px] text-right tabular-nums outline-none focus:border-[var(--display)]"
                          />
                        </div>
                      )}

                      {active && m.id === "card" && (
                        <div className="px-4 pb-4 space-y-2.5 border-t border-[rgba(36,27,21,0.12)] pt-3">
                          <input
                            type="text"
                            value={cardName}
                            onChange={(e) => setCardName(e.target.value)}
                            placeholder="الاسم كما يظهر على البطاقة"
                            className="w-full h-10 px-3 bg-[var(--page)] border border-[rgba(36,27,21,0.3)] text-[13px] outline-none focus:border-[var(--display)]"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            inputMode="numeric"
                            maxLength={19}
                            value={cardNumber}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/\D/g, "").slice(0, 16);
                              setCardNumber(raw.replace(/(.{4})/g, "$1 ").trim());
                            }}
                            placeholder="5078 0300 0000 0000"
                            className="w-full h-10 px-3 bg-[var(--page)] border border-[rgba(36,27,21,0.3)] text-[13px] text-right tabular-nums outline-none focus:border-[var(--display)]"
                          />
                          <div className="grid grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              dir="ltr"
                              maxLength={5}
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(e.target.value)}
                              placeholder="MM/YY"
                              className="w-full h-10 px-3 bg-[var(--page)] border border-[rgba(36,27,21,0.3)] text-[13px] text-right tabular-nums outline-none focus:border-[var(--display)]"
                            />
                            <input
                              type="password"
                              dir="ltr"
                              maxLength={4}
                              value={cardCvv}
                              onChange={(e) =>
                                setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                              }
                              placeholder="CVV"
                              className="w-full h-10 px-3 bg-[var(--page)] border border-[rgba(36,27,21,0.3)] text-[13px] text-right tabular-nums outline-none focus:border-[var(--display)]"
                            />
                          </div>
                          <p className="text-[11px] text-[rgba(36,27,21,0.6)]">
                            يدعم فيزا وماستركارد وبطاقات ميزة المصرية. (واجهة تجريبية، لا
                            يتم خصم أي مبلغ فعلي).
                          </p>
                        </div>
                      )}

                      {active && m.id === "installments" && (
                        <div className="px-4 pb-4 space-y-3 border-t border-[rgba(36,27,21,0.12)] pt-3">
                          <div className="flex flex-wrap gap-2">
                            {INSTALLMENT_PROVIDERS.map((ip) => (
                              <button
                                key={ip}
                                type="button"
                                onClick={() => setInstallmentProvider(ip)}
                                className={`px-3 py-1.5 text-[12px] rounded-full border transition-colors ${
                                  installmentProvider === ip
                                    ? "border-[var(--display)] bg-[var(--display)] text-[var(--page)]"
                                    : "border-[rgba(36,27,21,0.3)] text-[var(--ink)]"
                                }`}
                              >
                                {ip}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {INSTALLMENT_MONTHS.map((months) => {
                              const monthly = Math.ceil(grandTotal / months);
                              const selected = installmentMonths === months;
                              return (
                                <button
                                  key={months}
                                  type="button"
                                  onClick={() => setInstallmentMonths(months)}
                                  className={`py-2 px-1 border text-center transition-colors ${
                                    selected
                                      ? "border-[var(--display)] bg-[var(--display)] text-[var(--page)]"
                                      : "border-[rgba(36,27,21,0.28)]"
                                  }`}
                                >
                                  <div className="text-[12px] font-medium">
                                    {months} شهور
                                  </div>
                                  <div className="text-[11px] tabular-nums opacity-85 mt-0.5">
                                    {formatEGP(monthly)}/شهر
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {formError && (
                <p className="text-[13px] text-[var(--display)] font-medium">
                  {formError}
                </p>
              )}
            </form>
          ) : enrichedCart.length === 0 ? (
            <div className="py-12 text-center space-y-5">
              <p className="font-ruqaa text-[30px] text-[var(--display)]">
                سلتك فارغة الآن
              </p>
              <p className="text-[14px] text-[rgba(36,27,21,0.68)] max-w-xs mx-auto leading-relaxed">
                استكشف عطورنا الزهرية والخشبية والحمضية والزيوت الصافية وأضف ما يليق بك.
              </p>
              {upsellProducts.length > 0 && (
                <div className="pt-6 border-t border-[rgba(36,27,21,0.16)] text-right space-y-3">
                  <p className="text-[13px] font-medium text-[var(--display)]">
                    مختارات نبدأ بها
                  </p>
                  {upsellProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 py-2 border-b border-[rgba(36,27,21,0.1)]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onOpenProduct(p);
                          onClose();
                        }}
                        className="flex items-center gap-3 text-right min-w-0"
                      >
                        <div
                          className="w-11 h-15 shrink-0 overflow-hidden bg-[var(--oval)]"
                          style={{ borderRadius: "50%" }}
                        >
                          <div
                            className="w-full h-full"
                            style={{
                              backgroundImage: `url("${SHEETS[p.bottleSheet]}")`,
                              backgroundSize: "200% 200%",
                              backgroundPosition: getCellBgPosition(p.cell),
                              transform: `scale(${p.zoom}) translate(${p.shiftX * 100}%, ${p.shiftY * 100}%)`,
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-ruqaa text-[18px] text-[var(--display)] truncate">
                            {p.name}
                          </div>
                          <div className="text-[12px] text-[rgba(36,27,21,0.65)] tabular-nums">
                            {p.familyLabel} · {formatEGP(p.price)}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAddProduct(p, 50)}
                        className="shrink-0 px-3.5 py-1.5 rounded-full border border-[rgba(36,27,21,0.4)] text-[12px] hover:bg-[var(--display)] hover:border-[var(--display)] hover:text-[var(--page)] transition-colors"
                      >
                        + أضف
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Free shipping indicator */}
              <div className="space-y-2 pb-4 border-b border-[rgba(36,27,21,0.14)]">
                <p className="text-[12px] text-[rgba(36,27,21,0.78)]">
                  {qualifiesFreeShipping
                    ? "طلبك مؤهل للشحن المجاني داخل جميع محافظات مصر."
                    : `أضف ${formatEGP(remainingForFree)} للحصول على شحن مجاني داخل مصر.`}
                </p>
                <div className="w-full h-[2px] bg-[rgba(36,27,21,0.15)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--display)] transition-all duration-500"
                    style={{ width: `${freeProgress}%` }}
                  />
                </div>
              </div>

              {/* Cart Items */}
              <div className="divide-y divide-[rgba(36,27,21,0.14)]">
                {enrichedCart.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="py-4 flex gap-4 items-center"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onOpenProduct(item.product);
                        onClose();
                      }}
                      className="w-14 h-20 shrink-0 overflow-hidden bg-[var(--oval)]"
                      style={{ borderRadius: "50%" }}
                      aria-label={item.product.name}
                    >
                      <div
                        className="w-full h-full"
                        style={{
                          backgroundImage: `url("${SHEETS[item.product.bottleSheet]}")`,
                          backgroundSize: "200% 200%",
                          backgroundPosition: getCellBgPosition(item.product.cell),
                          transform: `scale(${item.product.zoom}) translate(${item.product.shiftX * 100}%, ${item.product.shiftY * 100}%)`,
                        }}
                      />
                    </button>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onOpenProduct(item.product);
                            onClose();
                          }}
                          className="font-ruqaa text-[19px] leading-snug text-[var(--display)] text-right truncate hover:opacity-80"
                        >
                          {item.product.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId, item.size)}
                          aria-label="حذف المنتج"
                          className="p-1 text-[rgba(36,27,21,0.45)] hover:text-[var(--display)] transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-[12px] text-[rgba(36,27,21,0.65)]">
                        {item.product.familyLabel} · {getSizeLabel(item.size)}
                      </div>

                      <div className="flex items-center justify-between pt-1.5">
                        <div className="inline-flex items-center border border-[rgba(36,27,21,0.28)]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, -1)}
                            aria-label="تقليل الكمية"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[rgba(230,208,200,0.45)]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-[13px] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, 1)}
                            aria-label="زيادة الكمية"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[rgba(230,208,200,0.45)]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-ruqaa text-[20px] text-[var(--ink)] tabular-nums">
                          {formatEGP(item.lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <form
                onSubmit={handleApplyPromo}
                className="pt-4 border-t border-[rgba(36,27,21,0.14)] space-y-2"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="كود الخصم (مثال: RAYHANA10)"
                    className="flex-1 h-10 px-3 bg-transparent border border-[rgba(36,27,21,0.3)] text-[13px] outline-none focus:border-[var(--display)]"
                  />
                  <button
                    type="submit"
                    className="px-4 h-10 border border-[var(--ink)] text-[13px] hover:bg-[var(--ink)] hover:text-[var(--page)] transition-colors whitespace-nowrap"
                  >
                    تطبيق
                  </button>
                </div>
                {promoMessage && (
                  <p className="text-[12px] text-[var(--display)]">{promoMessage}</p>
                )}
              </form>

              {/* Same-family upsells */}
              {upsellProducts.length > 0 && (
                <div className="pt-4 border-t border-[rgba(36,27,21,0.14)] space-y-2.5">
                  <p className="text-[13px] font-medium text-[var(--display)]">
                    أكمل مجموعتك من نفس العائلة
                  </p>
                  <div className="space-y-2">
                    {upsellProducts.slice(0, 2).map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 py-1.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-9 h-12 shrink-0 overflow-hidden bg-[var(--oval)]"
                            style={{ borderRadius: "50%" }}
                          >
                            <div
                              className="w-full h-full"
                              style={{
                                backgroundImage: `url("${SHEETS[p.bottleSheet]}")`,
                                backgroundSize: "200% 200%",
                                backgroundPosition: getCellBgPosition(p.cell),
                                transform: `scale(${p.zoom}) translate(${p.shiftX * 100}%, ${p.shiftY * 100}%)`,
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-ruqaa text-[17px] text-[var(--display)] truncate">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-[rgba(36,27,21,0.65)] tabular-nums">
                              {formatEGP(p.price)} · ٥٠ مل
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onQuickAddProduct(p, 50)}
                          className="shrink-0 px-3 py-1 rounded-full border border-[rgba(36,27,21,0.35)] text-[12px] hover:bg-[var(--display)] hover:border-[var(--display)] hover:text-[var(--page)] transition-colors"
                        >
                          + أضف
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer inside drawer */}
        {drawerView === "cart" && enrichedCart.length > 0 && step !== "done" && (
          <div className="border-t border-[rgba(36,27,21,0.2)] px-6 py-4 space-y-3 bg-[var(--page)]">
            <div className="space-y-1.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[rgba(36,27,21,0.7)]">المجموع الفرعي</span>
                <span className="tabular-nums">{formatEGP(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[var(--display)]">
                  <span>الخصم</span>
                  <span className="tabular-nums">- {formatEGP(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[rgba(36,27,21,0.7)]">
                  الشحن ({govObj.name})
                </span>
                <span className="tabular-nums">
                  {shippingFee === 0 ? "مجاني" : formatEGP(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-[rgba(36,27,21,0.14)]">
                <span className="font-medium text-[14px]">الإجمالي</span>
                <span className="font-ruqaa text-[26px] text-[var(--display)] tabular-nums leading-none">
                  {formatEGP(grandTotal)}
                </span>
              </div>
            </div>

            {step === "bag" && (
              <button
                type="button"
                onClick={() => setStep("shipping")}
                className="w-full h-12 rounded-full bg-[var(--display)] text-[var(--page)] text-[14px] font-medium hover:opacity-90 transition-opacity"
              >
                إتمام الطلب والدفع
              </button>
            )}
            {step === "shipping" && (
              <button
                type="submit"
                form="rayhana-shipping-form"
                className="w-full h-12 rounded-full bg-[var(--display)] text-[var(--page)] text-[14px] font-medium hover:opacity-90 transition-opacity"
              >
                المتابعة لاختيار طريقة الدفع
              </button>
            )}
            {step === "payment" && (
              <button
                type="submit"
                form="rayhana-payment-form"
                className="w-full h-12 rounded-full bg-[var(--display)] text-[var(--page)] text-[14px] font-medium hover:opacity-90 transition-opacity"
              >
                تأكيد الطلب — {formatEGP(grandTotal)}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
