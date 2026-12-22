import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import {
  BottleSize,
  CATEGORIES,
  FAMILY_LABELS,
  FamilyKey,
  getCellBgPosition,
  Product,
  PRODUCTS,
  SHEETS,
  SMALL_SWITCHER_IDS,
} from "./data/catalog";
import { useViewportLayout } from "./hooks/useViewportLayout";
import {
  formatEGP,
  getOrderedProducts,
  getSizeLabel,
  getSizePrice,
  getStretchAmount,
} from "./utils/format";
import { OvalBottle } from "./components/OvalBottle";
import { RingCursor } from "./components/RingCursor";
import { CartDrawer, CartItem, SavedOrder } from "./components/CartDrawer";

type ViewName = "categories" | "products" | "product";
type PillFilter = "floral" | "all" | "woody";

const STORAGE_CART_KEY = "rayhana_cart_v1";
const STORAGE_ORDERS_KEY = "rayhana_orders_v1";

// Exact scattered oval slots for the 1440 x 848 wide frame (shifted up cleanly to sit below the 100u header)
const WIDE_SLOTS = [
  { x: 258, y: 242, w: 218, h: 305 },
  { x: 1248, y: 495, w: 258, h: 361 },
  { x: 591, y: 410, w: 266, h: 372 },
  { x: 936, y: 302, w: 242, h: 330 },
  { x: 156, y: 564, w: 197, h: 277 },
  { x: 905, y: 895, w: 236, h: 330 },
  { x: 560, y: 978, w: 250, h: 345 },
  { x: 1215, y: 1030, w: 240, h: 332 },
  { x: 240, y: 1030, w: 262, h: 362 },
  { x: 880, y: 1320, w: 262, h: 362 },
  { x: 540, y: 1490, w: 230, h: 318 },
  { x: 1230, y: 1510, w: 250, h: 345 },
  // Clean continuation slots for expanded 20-product catalog
  { x: 228, y: 1535, w: 226, h: 314 },
  { x: 920, y: 1840, w: 248, h: 344 },
  { x: 575, y: 1945, w: 242, h: 336 },
  { x: 1228, y: 1975, w: 234, h: 324 },
  { x: 248, y: 2010, w: 244, h: 338 },
  { x: 885, y: 2310, w: 236, h: 328 },
  { x: 545, y: 2410, w: 250, h: 346 },
  { x: 1210, y: 2445, w: 240, h: 332 },
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [view, setView] = useState<ViewName>("categories");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [activeCategoryIdx, setActiveCategoryIdx] = useState<number>(2); // Starts on زهري (floral)
  const [displayCategoryIdx, setDisplayCategoryIdx] = useState<number>(2);
  const [pillFilter, setPillFilter] = useState<PillFilter>("all");
  const [subFilter, setSubFilter] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<number>(4); // Default hero fig bottle
  const [selectedSize, setSelectedSize] = useState<BottleSize>(50);
  const [productQty, setProductQty] = useState<number>(1);

  // Cart & Orders persisted in localStorage
  const [cart, setCart] = useState<CartItem[]>(() => loadStorage<CartItem[]>(STORAGE_CART_KEY, []));
  const [orders, setOrders] = useState<SavedOrder[]>(() =>
    loadStorage<SavedOrder[]>(STORAGE_ORDERS_KEY, [])
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [quickAddedId, setQuickAddedId] = useState<number | null>(null);

  // Touch first-tap active oval tracking
  const [touchActiveOvalKey, setTouchActiveOvalKey] = useState<string | null>(null);

  // Subtle entrance settle
  const [entranceReady, setEntranceReady] = useState(false);
  const [panelEntering, setPanelEntering] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);

  // Categories word-stretch and pair glide state
  const [wordStretch, setWordStretch] = useState(0);
  const [pairTransition, setPairTransition] = useState<{
    fromIdx: number;
    toIdx: number;
    direction: 1 | -1;
    progress: number;
  } | null>(null);

  // Sliding filter pill measurement
  const pillContainerRef = useRef<HTMLDivElement | null>(null);
  const pillBtnRefs = useRef<Record<PillFilter, HTMLButtonElement | null>>({
    floral: null,
    all: null,
    woody: null,
  });
  const [pillRect, setPillRect] = useState<{ left: number; width: number }>({ left: 0, width: 0 });

  // Active category word measurement for hairline gap
  const activeWordRef = useRef<HTMLButtonElement | null>(null);
  const [activeWordWidth, setActiveWordWidth] = useState(210);

  // Smooth inner scroll container for Products view
  const productsScrollRef = useRef<HTMLDivElement | null>(null);
  const scrollTargetRef = useRef(0);
  const scrollRafRef = useRef(0);

  // Product detail scroll ref
  const productScrollRef = useRef<HTMLDivElement | null>(null);

  // Wheel state machine ref for Categories stepping
  const wheelStateRef = useRef({
    lastEventTime: 0,
    lastDir: 0,
    lastDelta: 0,
    recentAvg: 0,
    armed: true,
    lastStepTime: 0,
    queuedDir: null as (1 | -1) | null,
    isStepping: false,
    stepTimer: 0 as number | undefined,
    touchStartY: 0 as number | null,
  });

  const activeCategoryIdxRef = useRef(activeCategoryIdx);
  activeCategoryIdxRef.current = activeCategoryIdx;

  const viewport = useViewportLayout(isTransitioning);
  const { width: W, height: H, mode, u, X, isTouch, reducedMotion } = viewport;

  const activeCategory = CATEGORIES[activeCategoryIdx];
  const currentProduct =
    PRODUCTS.find((p) => p.id === selectedProductId) ?? PRODUCTS[4];

  const totalCartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // Save cart & orders
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
    }
  }, [orders]);

  // Preload fonts & all image sheets once, capped at 5s
  useEffect(() => {
    let cancelled = false;
    const urls = Object.values(SHEETS);
    const imgPromises = urls.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = src;
        })
    );
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 4500));

    Promise.race([Promise.all([...imgPromises, fontsReady]), timeout]).then(() => {
      if (!cancelled) {
        setEntranceReady(true);
        window.setTimeout(() => {
          if (!cancelled) setFilterVisible(true);
        }, reducedMotion ? 0 : 420);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [reducedMotion]);

  // Update history on view changes
  const pushHistoryState = useCallback(
    (nextView: ViewName, catIdx: number, prodId?: number) => {
      const state = { view: nextView, catIdx, prodId: prodId ?? selectedProductId };
      try {
        window.history.pushState(state, "", `#${nextView}${nextView === "product" ? `-${prodId}` : ""}`);
      } catch {
        // ignore sandbox history errors
      }
    },
    [selectedProductId]
  );

  // Browser back/forward support
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const st = e.state as { view?: ViewName; catIdx?: number; prodId?: number } | null;
      if (!st || !st.view) {
        setView("categories");
        return;
      }
      if (typeof st.catIdx === "number" && st.catIdx >= 0 && st.catIdx < CATEGORIES.length) {
        setActiveCategoryIdx(st.catIdx);
        setDisplayCategoryIdx(st.catIdx);
      }
      if (typeof st.prodId === "number") {
        setSelectedProductId(st.prodId);
      }
      setView(st.view);
      setTouchActiveOvalKey(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Measure active category word width for the hairline gap
  useEffect(() => {
    if (view !== "categories") return;
    const measure = () => {
      const el = activeWordRef.current;
      if (el) {
        setActiveWordWidth(el.getBoundingClientRect().width);
      }
    };
    measure();
    const t = window.setTimeout(measure, 120);
    return () => window.clearTimeout(t);
  }, [view, activeCategoryIdx, W, H, entranceReady]);

  // Measure sliding filter pill position
  useEffect(() => {
    if (view === "product") return;
    const updatePill = () => {
      const container = pillContainerRef.current;
      const btn = pillBtnRefs.current[pillFilter];
      if (!container || !btn) return;
      const cRect = container.getBoundingClientRect();
      const bRect = btn.getBoundingClientRect();
      setPillRect({
        left: bRect.left - cRect.left,
        width: bRect.width,
      });
    };
    updatePill();
    const t = window.setTimeout(updatePill, 80);
    return () => window.clearTimeout(t);
  }, [pillFilter, view, W, H, filterVisible]);

  // Perform a single category step with word stretch & opposite-direction pair glide
  const performCategoryStep = useCallback(
    (dir: 1 | -1) => {
      const fromIdx = activeCategoryIdxRef.current;
      const toIdx = fromIdx + dir;
      if (toIdx < 0 || toIdx >= CATEGORIES.length) return;

      const ws = wheelStateRef.current;
      ws.isStepping = true;
      ws.lastStepTime = performance.now();
      setTouchActiveOvalKey(null);

      setActiveCategoryIdx(toIdx);

      if (reducedMotion) {
        setDisplayCategoryIdx(toIdx);
        setWordStretch(0);
        setPairTransition(null);
        ws.isStepping = false;
        return;
      }

      // Word stretch over 660ms
      const wordDuration = 660;
      const wordStart = performance.now();
      const tickWord = (now: number) => {
        const x = (now - wordStart) / wordDuration;
        if (x < 1) {
          setWordStretch(getStretchAmount(x));
          requestAnimationFrame(tickWord);
        } else {
          setWordStretch(0);
        }
      };
      requestAnimationFrame(tickWord);

      // Pair glide starts 170ms later and runs 1270ms
      const pairDelay = 170;
      const pairDuration = 1270;
      const pairStart = performance.now() + pairDelay;

      setPairTransition({
        fromIdx,
        toIdx,
        direction: dir,
        progress: 0,
      });

      const tickPair = (now: number) => {
        if (now < pairStart) {
          requestAnimationFrame(tickPair);
          return;
        }
        const x = Math.min(1, (now - pairStart) / pairDuration);
        // cubic-bezier(.72, 0, .12, 1) approximated smoothly via smoothstep power curve
        const eased = x < 0.5 ? 4 * Math.pow(x, 3) : 1 - Math.pow(-2 * x + 2, 3.2) / 2;
        setPairTransition({
          fromIdx,
          toIdx,
          direction: dir,
          progress: eased,
        });
        if (x < 1) {
          requestAnimationFrame(tickPair);
        } else {
          setDisplayCategoryIdx(toIdx);
          setPairTransition(null);
        }
      };
      requestAnimationFrame(tickPair);

      if (ws.stepTimer) window.clearTimeout(ws.stepTimer);
      ws.stepTimer = window.setTimeout(() => {
        ws.isStepping = false;
        if (ws.queuedDir !== null) {
          const nextDir = ws.queuedDir;
          ws.queuedDir = null;
          performCategoryStep(nextDir);
        }
      }, 1100);
    },
    [reducedMotion]
  );

  const requestCategoryStep = useCallback(
    (dir: 1 | -1) => {
      const ws = wheelStateRef.current;
      const next = activeCategoryIdxRef.current + dir;
      if (next < 0 || next >= CATEGORIES.length) return;
      if (ws.isStepping) {
        ws.queuedDir = dir;
        return;
      }
      performCategoryStep(dir);
    },
    [performCategoryStep]
  );

  // View Navigation helpers
  const triggerPanelEnter = useCallback(() => {
    if (reducedMotion) return;
    setPanelEntering(true);
    window.setTimeout(() => setPanelEntering(false), 700);
  }, [reducedMotion]);

  const openCategories = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setTouchActiveOvalKey(null);
    if (view !== "categories") {
      triggerPanelEnter();
      setView("categories");
      setPillFilter("all");
      setSubFilter(null);
      pushHistoryState("categories", activeCategoryIdx);
    }
    window.setTimeout(() => setIsTransitioning(false), reducedMotion ? 20 : 520);
  }, [view, activeCategoryIdx, isTransitioning, triggerPanelEnter, pushHistoryState, reducedMotion]);

  const openProducts = useCallback(
    (catIdx?: number, nextPill?: PillFilter) => {
      if (isTransitioning) return;
      const targetIdx = typeof catIdx === "number" ? catIdx : activeCategoryIdx;
      setIsTransitioning(true);
      setTouchActiveOvalKey(null);
      setActiveCategoryIdx(targetIdx);
      setDisplayCategoryIdx(targetIdx);
      if (nextPill) setPillFilter(nextPill);
      setSubFilter(null);
      if (view === "product") triggerPanelEnter();
      setView("products");
      pushHistoryState("products", targetIdx);
      scrollTargetRef.current = 0;
      if (productsScrollRef.current) {
        productsScrollRef.current.scrollTop = 0;
      }
      window.setTimeout(() => setIsTransitioning(false), reducedMotion ? 20 : 520);
    },
    [activeCategoryIdx, view, isTransitioning, triggerPanelEnter, pushHistoryState, reducedMotion]
  );

  const openProduct = useCallback(
    (product: Product) => {
      if (isTransitioning) return;
      setIsTransitioning(true);
      setTouchActiveOvalKey(null);
      setSelectedProductId(product.id);
      setSelectedSize(50);
      setProductQty(1);
      setView("product");
      pushHistoryState("product", activeCategoryIdx, product.id);
      if (productScrollRef.current) {
        productScrollRef.current.scrollTop = 0;
      }
      window.setTimeout(() => setIsTransitioning(false), reducedMotion ? 20 : 520);
    },
    [activeCategoryIdx, isTransitioning, pushHistoryState, reducedMotion]
  );

  // Cart Actions
  const addToCart = useCallback((product: Product, size: BottleSize, qty: number) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id && i.size === size);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id && i.size === size
            ? { ...i, quantity: i.quantity + qty }
            : i
        );
      }
      return [...prev, { productId: product.id, size, quantity: qty }];
    });
  }, []);

  const handleProductAddToCart = () => {
    addToCart(currentProduct, selectedSize, productQty);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1200);
  };

  const handleQuickAdd = (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 50, 1);
    setQuickAddedId(product.id);
    window.setTimeout(() => {
      setQuickAddedId((prev) => (prev === product.id ? null : prev));
    }, 1100);
  };

  const handleUpdateQty = (productId: number, size: BottleSize, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: number, size: BottleSize) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size))
    );
  };

  const handleCompleteOrder = (order: SavedOrder) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
  };

  // Exact wheel & keyboard handling for Categories view
  useEffect(() => {
    if (view !== "categories" || isCartOpen) return;

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1) return;
      e.preventDefault();
      const now = performance.now();
      const ws = wheelStateRef.current;
      const absDelta = Math.abs(e.deltaY);
      const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;

      const gap = now - ws.lastEventTime;
      const dirChanged = ws.lastDir !== 0 && dir !== ws.lastDir;

      if (gap > 180 || dirChanged) {
        ws.armed = true;
        ws.recentAvg = absDelta;
      } else {
        if (absDelta < ws.lastDelta * 0.92) {
          ws.armed = true;
        }
        const spike = ws.recentAvg > 0 && absDelta > ws.recentAvg * 1.35;
        if (spike) ws.armed = true;
        ws.recentAvg = ws.recentAvg * 0.75 + absDelta * 0.25;
      }

      ws.lastEventTime = now;
      ws.lastDir = dir;
      ws.lastDelta = absDelta;

      const timeSinceStep = now - ws.lastStepTime;
      if (ws.armed) {
        ws.armed = false;
        requestCategoryStep(dir);
      } else if (absDelta >= 8 && timeSinceStep >= 1100) {
        requestCategoryStep(dir);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      wheelStateRef.current.touchStartY = e.touches[0]?.clientY ?? null;
    };

    const onTouchEnd = (e: TouchEvent) => {
      const startY = wheelStateRef.current.touchStartY;
      wheelStateRef.current.touchStartY = null;
      if (startY === null) return;
      const endY = e.changedTouches[0]?.clientY ?? startY;
      const diff = startY - endY;
      if (Math.abs(diff) > 36) {
        requestCategoryStep(diff > 0 ? 1 : -1);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [view, isCartOpen, requestCategoryStep]);

  // Smooth wheel inertia scrolling for Products view on desktop
  useEffect(() => {
    if (view !== "products" || isTouch || reducedMotion || isCartOpen) return;
    const container = productsScrollRef.current;
    if (!container) return;

    scrollTargetRef.current = container.scrollTop;
    let lastTime = performance.now();

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[role="dialog"]')) return;
      e.preventDefault();
      const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
      scrollTargetRef.current = Math.max(
        0,
        Math.min(maxScroll, scrollTargetRef.current + e.deltaY)
      );
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const alpha = 1 - Math.exp(-dt / 0.15);
      const current = container.scrollTop;
      const diff = scrollTargetRef.current - current;
      if (Math.abs(diff) > 0.3) {
        container.scrollTop = current + diff * alpha;
      }
      scrollRafRef.current = requestAnimationFrame(tick);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    scrollRafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(scrollRafRef.current);
    };
  }, [view, isTouch, reducedMotion, isCartOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isCartOpen) {
        if (e.key === "Escape") setIsCartOpen(false);
        return;
      }
      if (e.key === "Escape") {
        if (view === "product") openProducts();
        else if (view === "products") openCategories();
        return;
      }
      if (view === "categories") {
        if (e.key === "ArrowDown" || e.key === "PageDown") {
          e.preventDefault();
          requestCategoryStep(1);
        } else if (e.key === "ArrowUp" || e.key === "PageUp") {
          e.preventDefault();
          requestCategoryStep(-1);
        } else if (e.key === "Enter") {
          const activeEl = document.activeElement;
          if (!activeEl || activeEl === document.body) {
            openProducts();
          }
        }
      } else if (view === "products" && productsScrollRef.current) {
        const el = productsScrollRef.current;
        const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
        if (e.key === "ArrowDown") {
          e.preventDefault();
          scrollTargetRef.current = Math.min(maxScroll, el.scrollTop + 120);
          if (isTouch || reducedMotion) el.scrollTop = scrollTargetRef.current;
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          scrollTargetRef.current = Math.max(0, el.scrollTop - 120);
          if (isTouch || reducedMotion) el.scrollTop = scrollTargetRef.current;
        } else if (e.key === "PageDown") {
          e.preventDefault();
          scrollTargetRef.current = Math.min(maxScroll, el.scrollTop + H * 0.8);
          if (isTouch || reducedMotion) el.scrollTop = scrollTargetRef.current;
        } else if (e.key === "PageUp") {
          e.preventDefault();
          scrollTargetRef.current = Math.max(0, el.scrollTop - H * 0.8);
          if (isTouch || reducedMotion) el.scrollTop = scrollTargetRef.current;
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    view,
    isCartOpen,
    isTouch,
    reducedMotion,
    H,
    requestCategoryStep,
    openProducts,
    openCategories,
  ]);

  // Filtered & ordered products for Products View
  const filteredProducts = useMemo(() => {
    const ordered = getOrderedProducts(
      PRODUCTS,
      activeCategory.leftProductId,
      activeCategory.rightProductId
    );
    if (subFilter) {
      return ordered.filter(
        (p) =>
          p.tags.includes(subFilter) ||
          p.notes.some((n) => n.includes(subFilter)) ||
          p.name.includes(subFilter)
      );
    }
    if (pillFilter !== "all") {
      return ordered.filter((p) => p.family === pillFilter);
    }
    // When entering a specific category like oils/citrus/woody/floral/gifts/new, show matching first then all
    if (activeCategory.key === "oils") {
      return [
        ...ordered.filter((p) => p.family === "oils"),
        ...ordered.filter((p) => p.family !== "oils"),
      ];
    }
    if (activeCategory.key === "citrus") {
      return [
        ...ordered.filter((p) => p.family === "citrus"),
        ...ordered.filter((p) => p.family !== "citrus"),
      ];
    }
    if (activeCategory.key === "woody") {
      return [
        ...ordered.filter((p) => p.family === "woody"),
        ...ordered.filter((p) => p.family !== "woody"),
      ];
    }
    if (activeCategory.key === "gifts") {
      return [
        ...ordered.filter((p) => p.isGift),
        ...ordered.filter((p) => !p.isGift),
      ];
    }
    if (activeCategory.key === "new") {
      return [
        ...ordered.filter((p) => p.isNew),
        ...ordered.filter((p) => !p.isNew),
      ];
    }
    return ordered;
  }, [activeCategory, pillFilter, subFilter]);

  // Same-family related products for Product View ("منتجات أخرى من نفس النوع")
  const sameFamilyProducts = useMemo(() => {
    return PRODUCTS.filter(
      (p) => p.family === currentProduct.family && p.id !== currentProduct.id
    );
  }, [currentProduct]);

  // Layout metrics per breakpoint
  const sideMargin = mode === "wide" ? 52 * X : mode === "tablet" ? 36 : 20;
  const lineEdge = sideMargin * 0.62;
  const navCenterY =
    mode === "wide" ? Math.max(20, 40 * u) : mode === "tablet" ? 36 : 28;
  const navTextSize =
    mode === "wide" ? Math.max(13, 21 * u) : mode === "tablet" ? 17 : 14;
  const brandTextSize =
    mode === "wide" ? Math.max(22, 34 * u) : mode === "tablet" ? 26 : 22;

  // Category typography & spacing
  const wordSize = mode === "wide" ? Math.max(54, 102 * u) : mode === "tablet" ? 64 : 52;
  const baseWordStep =
    mode === "wide" ? Math.max(76, 126 * u) : mode === "tablet" ? 82 : 68;
  const wordStep = baseWordStep * (1 + wordStretch * 0.2);
  const activeWordY =
    mode === "wide" ? H * 0.42 : mode === "tablet" ? H * 0.47 : H * 0.482;

  // Hairline target Y and gap
  const productsLineY = mode === "wide" ? Math.max(82, 100 * u) : mode === "tablet" ? 104 : 84;
  const hairlineY =
    view === "categories"
      ? activeWordY
      : view === "products"
      ? productsLineY
      : H + 30;
  const hairlineGap =
    view === "categories" ? activeWordWidth + wordSize * 0.36 : 0;
  const halfLineW = Math.max(0, W / 2 - lineEdge - hairlineGap / 2);

  // Pair oval dimensions on Categories
  const pairMetrics = useMemo(() => {
    if (mode === "wide") {
      return {
        w: 318 * u,
        h: 480 * u,
        leftCx: 1226 * X,
        rightCx: 216 * X,
        leftCy: H * 0.4835,
        rightCy: H * 0.4835,
      };
    }
    if (mode === "tablet") {
      return {
        w: 198,
        h: 299,
        leftCx: W * 0.848,
        rightCx: W * 0.152,
        leftCy: H * 0.6,
        rightCy: H * 0.36,
      };
    }
    // Phone
    const maxOvalH = Math.min(W * 0.66, (activeWordY - navCenterY - 48) * 1.15);
    const ovalH = Math.max(120, Math.min(220, maxOvalH));
    const ovalW = ovalH * 0.6625;
    return {
      w: ovalW,
      h: ovalH,
      leftCx: W * 0.7,
      rightCx: W * 0.3,
      leftCy: Math.max(navCenterY + 30 + ovalH / 2, activeWordY - wordSize * 0.9 - ovalH * 0.56),
      rightCy: Math.min(H - 96 - ovalH / 2, activeWordY + wordSize * 0.95 + ovalH * 0.58),
    };
  }, [mode, u, X, W, H, activeWordY, navCenterY, wordSize]);

  // Helper to handle bottom pill clicks
  const handlePillClick = (next: PillFilter) => {
    setTouchActiveOvalKey(null);
    if (view === "categories") {
      if (next === "floral") {
        openProducts(2, "floral");
      } else if (next === "woody") {
        openProducts(3, "woody");
      } else {
        setPillFilter("all");
      }
      return;
    }
    setSubFilter(null);
    setPillFilter(next);
    scrollTargetRef.current = 0;
    if (productsScrollRef.current) {
      productsScrollRef.current.scrollTo({
        top: 0,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  };

  // Compute grid height on Products view
  const productsCanvasHeight = useMemo(() => {
    const count = filteredProducts.length;
    if (count === 0) return H;
    if (mode === "wide") {
      if (count <= 2) return Math.max(H - productsLineY, 680 * u);
      const maxSlot = WIDE_SLOTS[Math.min(count - 1, WIDE_SLOTS.length - 1)];
      return Math.max(H - productsLineY, (maxSlot.y + maxSlot.h * 0.85) * u + 160);
    }
    if (mode === "tablet") {
      const ovalW = W * 0.235;
      const ovalH = ovalW * 1.42;
      const rows = Math.ceil(count / 3);
      return Math.max(H - productsLineY, rows * (ovalH + 115) + ovalH * 0.6 + 150);
    }
    const ovalW = W * 0.355;
    const ovalH = ovalW * 1.42;
    const rows = Math.ceil(count / 2);
    return Math.max(H - productsLineY, rows * (ovalH + 108) + ovalH * 0.6 + 150);
  }, [filteredProducts.length, mode, W, H, u, productsLineY]);

  // Compute active pair for Categories (plus outgoing/incoming during glide)
  const renderCategoryOvals = () => {
    const renderPair = (
      catIdx: number,
      offsetRightY: number,
      offsetLeftY: number,
      keyPrefix: string,
      interactive: boolean
    ) => {
      const cat = CATEGORIES[catIdx];
      const pA = PRODUCTS.find((p) => p.id === cat.leftProductId) ?? PRODUCTS[0];
      const pB = PRODUCTS.find((p) => p.id === cat.rightProductId) ?? PRODUCTS[1];
      const isPhone = mode === "phone";

      return (
        <React.Fragment key={`${keyPrefix}-${catIdx}`}>
          <div
            className="absolute"
            style={{
              left: `${pairMetrics.rightCx - pairMetrics.w / 2}px`,
              top: `${pairMetrics.rightCy - pairMetrics.h / 2}px`,
              transform: `translate3d(0, ${offsetRightY}px, 0)`,
              willChange: "transform",
            }}
          >
            <OvalBottle
              product={pA}
              width={pairMetrics.w}
              height={pairMetrics.h}
              u={u}
              isTouch={isTouch}
              reducedMotion={reducedMotion}
              interactive={interactive}
              pricePosition={isPhone ? "side-inner" : "below"}
              sideAlign="left"
              priceFontSize={mode === "phone" ? 16 : Math.max(15, 23 * u)}
              nameFontSize={mode === "phone" ? 18 : Math.max(20, 34 * u)}
              isTouchActive={touchActiveOvalKey === `cat-${catIdx}-${pA.id}`}
              onTouchActivate={() => setTouchActiveOvalKey(`cat-${catIdx}-${pA.id}`)}
              onSelect={openProduct}
              zIndex={3}
            />
          </div>

          <div
            className="absolute"
            style={{
              left: `${pairMetrics.leftCx - pairMetrics.w / 2}px`,
              top: `${pairMetrics.leftCy - pairMetrics.h / 2}px`,
              transform: `translate3d(0, ${offsetLeftY}px, 0)`,
              willChange: "transform",
            }}
          >
            <OvalBottle
              product={pB}
              width={pairMetrics.w}
              height={pairMetrics.h}
              u={u}
              isTouch={isTouch}
              reducedMotion={reducedMotion}
              interactive={interactive}
              pricePosition={isPhone ? "side-inner" : "below"}
              sideAlign="right"
              priceFontSize={mode === "phone" ? 16 : Math.max(15, 23 * u)}
              nameFontSize={mode === "phone" ? 18 : Math.max(20, 34 * u)}
              isTouchActive={touchActiveOvalKey === `cat-${catIdx}-${pB.id}`}
              onTouchActivate={() => setTouchActiveOvalKey(`cat-${catIdx}-${pB.id}`)}
              onSelect={openProduct}
              zIndex={3}
            />
          </div>
        </React.Fragment>
      );
    };

    if (pairTransition) {
      const dist = H * 1.22;
      const d = pairTransition.direction;
      const p = pairTransition.progress;
      return (
        <>
          {renderPair(
            pairTransition.fromIdx,
            -d * dist * p,
            d * dist * p,
            "out",
            false
          )}
          {renderPair(
            pairTransition.toIdx,
            d * dist * (1 - p),
            -d * dist * (1 - p),
            "in",
            true
          )}
        </>
      );
    }

    return renderPair(displayCategoryIdx, 0, 0, "rest", true);
  };

  // Large Product oval metrics
  const largeOvalW =
    mode === "wide"
      ? 690 * u
      : mode === "tablet"
      ? W * 0.56
      : W * 0.72;
  const largeOvalH =
    mode === "wide" ? largeOvalW * 1.48 : largeOvalW * 1.46;

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[var(--page)] text-[var(--ink)] select-none"
      dir="rtl"
      onClick={() => {
        if (isTouch && touchActiveOvalKey) setTouchActiveOvalKey(null);
      }}
    >
      {/* Pre-warm hidden sprite sheets so first coin flip is instant */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed opacity-[0.001] w-px h-px overflow-hidden -top-10 -left-10"
      >
        {Object.values(SHEETS).map((url) => (
          <img key={url} src={url} alt="" loading="eager" />
        ))}
      </div>

      {/* Custom Mouse Ring Cursor */}
      <RingCursor size={Math.max(30, 44 * u)} disabled={isTouch || reducedMotion} />

      {/* Shared Hairline — sits above page colour, behind ovals and category words */}
      <div
        className="hairline-piece z-[1]"
        style={{
          top: `${hairlineY}px`,
          left: `${lineEdge}px`,
          width: `${halfLineW}px`,
          opacity: view === "product" ? 0 : 1,
          transition: reducedMotion
            ? "none"
            : view === "product"
            ? "top 0.94s var(--ease-drop), opacity 0.2s ease 0.78s"
            : view === "products"
            ? "top 0.52s var(--ease-up), width 0.5s var(--ease-slide), opacity 0.3s ease"
            : "top 0.52s var(--ease-up), width 0.66s var(--ease-word), opacity 0.3s ease",
        }}
      />
      <div
        className="hairline-piece z-[1]"
        style={{
          top: `${hairlineY}px`,
          right: `${lineEdge}px`,
          width: `${halfLineW}px`,
          opacity: view === "product" ? 0 : 1,
          transition: reducedMotion
            ? "none"
            : view === "product"
            ? "top 0.94s var(--ease-drop), opacity 0.2s ease 0.78s"
            : view === "products"
            ? "top 0.52s var(--ease-up), width 0.5s var(--ease-slide), opacity 0.3s ease"
            : "top 0.52s var(--ease-up), width 0.66s var(--ease-word), opacity 0.3s ease",
        }}
      />

      {/* Shared Transparent Navbar */}
      <header
        className="fixed top-0 left-0 right-0 z-[70] pointer-events-none flex items-center justify-between"
        style={{
          height: `${navCenterY * 2}px`,
          paddingRight: `${sideMargin}px`,
          paddingLeft: `${mode === "wide" ? 30 * X : sideMargin}px`,
        }}
      >
        <button
          type="button"
          onClick={openCategories}
          className="pointer-events-auto font-ruqaa font-bold text-[var(--display)] leading-none whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
          style={{ fontSize: `${brandTextSize}px` }}
        >
          ريحانه
        </button>

        <nav
          className="pointer-events-auto flex items-center shrink-0"
          style={{ gap: `${mode === "wide" ? 56 * u : 24}px` }}
        >
          <button
            type="button"
            onClick={openCategories}
            className="font-ui font-medium text-[var(--ink)] leading-none whitespace-nowrap shrink-0 hover:text-[var(--display)] transition-colors"
            style={{ fontSize: `${navTextSize}px` }}
          >
            القائمة
          </button>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="font-ui font-medium text-[var(--ink)] leading-none whitespace-nowrap shrink-0 hover:text-[var(--display)] transition-colors tabular-nums"
            style={{ fontSize: `${navTextSize}px` }}
          >
            {totalCartCount > 0 ? `السلة ${totalCartCount}` : "السلة"}
          </button>
        </nav>
      </header>

      {/* Panel transition tint wash when returning */}
      {panelEntering && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[55]"
          style={{
            animation: "panelBgSettle 0.52s var(--ease-panel) forwards",
            opacity: 0.25,
          }}
        />
      )}

      {/* VIEW 1: CATEGORIES */}
      {view === "categories" && (
        <main
          className="relative w-full h-full overflow-hidden"
          style={{
            opacity: entranceReady ? 1 : 0.92,
            transition: reducedMotion ? "none" : "opacity 0.5s ease",
          }}
        >
          {/* Ovals pair for active category */}
          <div className="absolute inset-0 z-[3]">{renderCategoryOvals()}</div>

          {/* Centered vertical Ruq'ah category words */}
          <div className="pointer-events-none fixed inset-0 z-[4] flex items-center justify-center">
            {CATEGORIES.map((cat, idx) => {
              const delta = idx - activeCategoryIdx;
              const isPhoneHidden = mode === "phone" && Math.abs(delta) > 1;
              if (isPhoneHidden) return null;
              const isActive = idx === activeCategoryIdx;
              const yPos = activeWordY + delta * wordStep;

              return (
                <button
                  key={cat.key}
                  ref={isActive ? activeWordRef : null}
                  type="button"
                  onClick={() => {
                    if (isActive) {
                      openProducts(idx);
                    } else {
                      requestCategoryStep(delta > 0 ? 1 : -1);
                    }
                  }}
                  className="pointer-events-auto absolute font-ruqaa font-bold text-[var(--display)] whitespace-nowrap leading-none px-2 hover:opacity-80"
                  style={{
                    fontSize: `${wordSize}px`,
                    top: `${yPos}px`,
                    transform: "translateY(-50%)",
                    transition: reducedMotion
                      ? "none"
                      : "top 0.66s var(--ease-word), opacity 0.4s ease",
                    opacity: isActive ? 1 : 0.92,
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </main>
      )}

      {/* VIEW 2: PRODUCTS */}
      {view === "products" && (
        <main className="relative w-full h-full overflow-hidden">
          {/* Products Header (above the hairline) */}
          <div
            className="fixed left-0 right-0 z-[45] flex flex-col items-center pointer-events-none"
            style={{ top: `${mode === "wide" ? Math.max(46, 52 * u) : mode === "tablet" ? 64 : 50}px` }}
          >
            <h1
              className="font-ruqaa font-bold text-[var(--display)] leading-none whitespace-nowrap"
              style={{
                fontSize: `${mode === "wide" ? Math.max(22, 30 * u) : mode === "tablet" ? 24 : 20}px`,
              }}
            >
              {activeCategory.label}
            </h1>
          </div>

          {/* Sub-filters row directly below hairline */}
          <div
            className="fixed left-0 right-0 z-[45] flex items-center justify-center flex-wrap"
            style={{
              top: `${productsLineY + (mode === "wide" ? 13 * u : 10)}px`,
              gap: `${mode === "wide" ? Math.max(20, 42 * u) : mode === "tablet" ? 28 : 18}px`,
              paddingInline: `${sideMargin}px`,
            }}
          >
            {activeCategory.subFilters.map((sf) => {
              const active = subFilter === sf;
              return (
                <button
                  key={sf}
                  type="button"
                  onClick={() => {
                    setSubFilter((prev) => (prev === sf ? null : sf));
                    setPillFilter("all");
                    scrollTargetRef.current = 0;
                    if (productsScrollRef.current) {
                      productsScrollRef.current.scrollTo({
                        top: 0,
                        behavior: reducedMotion ? "auto" : "smooth",
                      });
                    }
                  }}
                  className="relative font-ui font-medium text-[var(--ink)] h-8 flex items-center whitespace-nowrap transition-opacity hover:opacity-75"
                  style={{
                    fontSize: `${mode === "wide" ? Math.max(14, 18 * u) : mode === "tablet" ? 15 : 13}px`,
                  }}
                >
                  {sf}
                  <span
                    className="subfilter-line absolute left-0 right-0 bottom-0 h-px bg-[var(--ink)]"
                    style={{
                      transform: active ? "scaleX(1)" : "scaleX(0)",
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Scrollable Scattered Oval Grid */}
          <div
            ref={productsScrollRef}
            className="editorial-scroll absolute left-0 right-0 bottom-0 overflow-y-auto overflow-x-hidden z-[5]"
            style={{
              top: `${productsLineY + 1}px`,
            }}
          >
            {filteredProducts.length === 0 ? (
              <div className="h-[60vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
                <p className="font-ruqaa text-[32px] text-[var(--display)]">
                  لا توجد عطور مطابقة لهذا الاختيار
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubFilter(null);
                    setPillFilter("all");
                  }}
                  className="px-6 py-2.5 rounded-full border border-[var(--ink)] text-[14px] hover:bg-[var(--ink)] hover:text-[var(--page)] transition-colors"
                >
                  عرض جميع العطور
                </button>
              </div>
            ) : (
              <div
                className="relative w-full"
                style={{
                  height: `${productsCanvasHeight}px`,
                }}
              >
                {filteredProducts.map((product, idx) => {
                  let cx = 0;
                  let cy = 0;
                  let ow = 220;
                  let oh = 310;

                  if (mode === "wide") {
                    if (filteredProducts.length === 1) {
                      cx = 720 * X;
                      cy = 340 * u;
                      ow = 282 * u;
                      oh = 390 * u;
                    } else if (filteredProducts.length === 2) {
                      const slot = idx === 0 ? WIDE_SLOTS[2] : WIDE_SLOTS[3];
                      cx = slot.x * X;
                      cy = slot.y * u;
                      ow = slot.w * u;
                      oh = slot.h * u;
                    } else {
                      const slot = WIDE_SLOTS[idx % WIDE_SLOTS.length];
                      cx = slot.x * X;
                      cy = slot.y * u;
                      ow = slot.w * u;
                      oh = slot.h * u;
                    }
                  } else if (mode === "tablet") {
                    const col = idx % 3;
                    const row = Math.floor(idx / 3);
                    ow = W * 0.235;
                    oh = ow * 1.42;
                    cx = W * (col === 0 ? 0.825 : col === 1 ? 0.5 : 0.175);
                    cy =
                      105 +
                      oh / 2 +
                      row * (oh + 115) +
                      (col === 1 ? oh * 0.42 : 0);
                  } else {
                    const col = idx % 2;
                    const row = Math.floor(idx / 2);
                    ow = W * 0.355;
                    oh = ow * 1.42;
                    cx = W * (col === 0 ? 0.73 : 0.27);
                    cy =
                      95 +
                      oh / 2 +
                      row * (oh + 108) +
                      (col === 1 ? oh * 0.45 : 0);
                  }

                  return (
                    <div
                      key={product.id}
                      className="absolute"
                      style={{
                        left: `${cx - ow / 2}px`,
                        top: `${cy - oh / 2}px`,
                        transition: reducedMotion
                          ? "none"
                          : `left 0.9s var(--ease-slide) ${Math.min(idx * 25, 180)}ms, top 0.9s var(--ease-slide) ${Math.min(idx * 25, 180)}ms`,
                      }}
                    >
                      <OvalBottle
                        product={product}
                        width={ow}
                        height={oh}
                        u={u}
                        isTouch={isTouch}
                        reducedMotion={reducedMotion}
                        priceFontSize={mode === "phone" ? 15 : Math.max(14, 21 * u)}
                        nameFontSize={mode === "phone" ? 16 : Math.max(18, 28 * u)}
                        showQuickAdd
                        isQuickAdded={quickAddedId === product.id}
                        onQuickAdd={handleQuickAdd}
                        isTouchActive={touchActiveOvalKey === `prod-${product.id}`}
                        onTouchActivate={() => setTouchActiveOvalKey(`prod-${product.id}`)}
                        onSelect={openProduct}
                        zIndex={4 + (idx % 5)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      )}

      {/* VIEW 3: PRODUCT */}
      {view === "product" && (
        <main
          ref={productScrollRef}
          className={`editorial-scroll relative w-full h-full z-[10] ${
            mode === "wide" ? "overflow-hidden" : "overflow-y-auto"
          }`}
        >
          {mode === "wide" ? (
            <div className="relative w-full h-full">
              {/* Fixed Giant Oval on the left side (RTL visual balance) */}
              <div
                className="fixed z-[12] pointer-events-auto"
                style={{
                  left: `${Math.max(24, 937 * X - largeOvalW / 2 - 440 * X)}px`,
                  top: `${Math.max(196 * u, 730 * u - largeOvalH / 2)}px`,
                }}
              >
                <OvalBottle
                  product={currentProduct}
                  width={largeOvalW}
                  height={largeOvalH}
                  u={u}
                  isTouch={isTouch}
                  reducedMotion={reducedMotion}
                  showPrice={false}
                  showFamily={false}
                  alwaysShowName
                  useHeroImage={currentProduct.usesHero}
                  interactive={false}
                  nameFontSize={Math.max(32, 62 * u)}
                  nameOffset={Math.max(18, 24 * u)}
                  zIndex={12}
                />
              </div>

              {/* Scrollable Right Column (Text & Purchase Controls) */}
              <div
                className="editorial-scroll absolute top-0 bottom-0 right-0 overflow-y-auto z-[15]"
                style={{
                  width: `${Math.max(360, 500 * X)}px`,
                  paddingRight: `${sideMargin}px`,
                  paddingLeft: "28px",
                }}
              >
                {/* Sticky path line backed by flat page colour */}
                <div
                  className="sticky top-0 z-[20] bg-[var(--page)] flex items-end"
                  style={{
                    paddingTop: `${Math.max(76, 92 * u)}px`,
                    paddingBottom: "14px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => openProducts()}
                    className="font-ui text-[14px] text-[var(--ink)] hover:text-[var(--display)] transition-colors whitespace-nowrap"
                  >
                    {currentProduct.familyLabel} · {currentProduct.tags[0]} · ريحانه
                  </button>
                </div>

                <ProductPurchaseColumn
                  product={currentProduct}
                  selectedSize={selectedSize}
                  onSelectSize={setSelectedSize}
                  qty={productQty}
                  onChangeQty={setProductQty}
                  onAddToCart={handleProductAddToCart}
                  addedFeedback={addedFeedback}
                  onSwitchProduct={(id) => {
                    setSelectedProductId(id);
                    setProductQty(1);
                    pushHistoryState("product", activeCategoryIdx, id);
                  }}
                  sameFamilyProducts={sameFamilyProducts}
                  onQuickAdd={handleQuickAdd}
                  quickAddedId={quickAddedId}
                  u={u}
                  isMobile={false}
                />
              </div>
            </div>
          ) : (
            /* Tablet & Phone vertical Product view */
            <div className="w-full pt-[88px] pb-16 px-6 flex flex-col items-center">
              <button
                type="button"
                onClick={() => openProducts()}
                className="self-start mb-6 font-ui text-[13px] text-[rgba(36,27,21,0.75)] hover:text-[var(--display)]"
              >
                العودة إلى {activeCategory.label}
              </button>

              <div className="mb-10 mt-10">
                <OvalBottle
                  product={currentProduct}
                  width={largeOvalW}
                  height={largeOvalH}
                  u={u}
                  isTouch={isTouch}
                  reducedMotion={reducedMotion}
                  showPrice={false}
                  showFamily={false}
                  alwaysShowName
                  useHeroImage={currentProduct.usesHero}
                  interactive={false}
                  nameFontSize={mode === "tablet" ? 36 : 26}
                  nameOffset={16}
                  zIndex={10}
                />
              </div>

              <div className="w-full max-w-[480px]">
                <ProductPurchaseColumn
                  product={currentProduct}
                  selectedSize={selectedSize}
                  onSelectSize={setSelectedSize}
                  qty={productQty}
                  onChangeQty={setProductQty}
                  onAddToCart={handleProductAddToCart}
                  addedFeedback={addedFeedback}
                  onSwitchProduct={(id) => {
                    setSelectedProductId(id);
                    setProductQty(1);
                    pushHistoryState("product", activeCategoryIdx, id);
                    productScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  sameFamilyProducts={sameFamilyProducts}
                  onQuickAdd={handleQuickAdd}
                  quickAddedId={quickAddedId}
                  u={u}
                  isMobile
                />
              </div>
            </div>
          )}
        </main>
      )}

      {/* Shared Bottom Floating Filter Pill (hidden on Product view) */}
      {view !== "product" && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[65] pointer-events-none"
          style={{
            bottom: `calc(${H * 0.0585}px - ${Math.max(30, 45 * u) / 2}px)`,
            opacity: filterVisible ? 1 : 0,
            transition: reducedMotion ? "none" : "opacity 0.36s ease",
          }}
        >
          <div
            ref={pillContainerRef}
            className="pointer-events-auto relative inline-flex items-center bg-[var(--page)] rounded-full"
            style={{
              gap: `${mode === "wide" ? Math.max(12, 30 * u) : 14}px`,
            }}
          >
            {/* Sliding 1px ink pill outline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 rounded-full border border-[var(--ink)]"
              style={{
                left: `${pillRect.left}px`,
                width: `${pillRect.width}px`,
                opacity: pillRect.width > 0 ? 1 : 0,
                transition: reducedMotion
                  ? "none"
                  : "left 0.6s var(--ease-slide), width 0.6s var(--ease-slide)",
              }}
            />

            {(["floral", "all", "woody"] as PillFilter[]).map((key) => {
              const label =
                key === "all" ? "الكل" : FAMILY_LABELS[key as FamilyKey];
              const isActive = pillFilter === key;
              return (
                <button
                  key={key}
                  ref={(el) => {
                    pillBtnRefs.current[key] = el;
                  }}
                  type="button"
                  onClick={() => handlePillClick(key)}
                  aria-pressed={isActive}
                  className="relative z-10 font-ui font-medium text-[var(--ink)] whitespace-nowrap rounded-full transition-opacity hover:opacity-75"
                  style={{
                    height: `${Math.max(34, 45 * u)}px`,
                    paddingInline: `${mode === "wide" ? Math.max(20, 34 * u) : 20}px`,
                    fontSize: `${mode === "wide" ? Math.max(13, 18 * u) : 14}px`,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Shopping Cart & Local Egyptian Checkout Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        orders={orders}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onQuickAddProduct={(product, size) => addToCart(product, size, 1)}
        onOpenProduct={openProduct}
        onCompleteOrder={handleCompleteOrder}
      />
    </div>
  );
}

interface ProductPurchaseColumnProps {
  product: Product;
  selectedSize: BottleSize;
  onSelectSize: (size: BottleSize) => void;
  qty: number;
  onChangeQty: (qty: number) => void;
  onAddToCart: () => void;
  addedFeedback: boolean;
  onSwitchProduct: (id: number) => void;
  sameFamilyProducts: Product[];
  onQuickAdd: (product: Product, e: React.MouseEvent) => void;
  quickAddedId: number | null;
  u: number;
  isMobile: boolean;
}

function ProductPurchaseColumn({
  product,
  selectedSize,
  onSelectSize,
  qty,
  onChangeQty,
  onAddToCart,
  addedFeedback,
  onSwitchProduct,
  sameFamilyProducts,
  onQuickAdd,
  quickAddedId,
  u,
  isMobile,
}: ProductPurchaseColumnProps) {
  const unitPrice = getSizePrice(product.price, selectedSize);

  return (
    <div
      className="w-full space-y-6 pb-20"
      style={{
        maxWidth: isMobile ? "100%" : `${Math.max(280, 400 * u)}px`,
        fontSize: `${isMobile ? 14 : Math.max(13, 17 * u)}px`,
      }}
    >
      {/* Price + Add to Cart */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div
            className="font-ruqaa text-[var(--ink)] tabular-nums leading-none"
            style={{ fontSize: `${isMobile ? 42 : Math.max(40, 56 * u)}px` }}
          >
            {formatEGP(unitPrice)}
          </div>
          <span className="text-[12px] text-[rgba(36,27,21,0.65)]">
            {product.concentration}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onAddToCart}
            className="flex-1 rounded-full bg-[var(--display)] text-[var(--page)] font-ui font-medium transition-opacity hover:opacity-90 whitespace-nowrap"
            style={{
              height: `${Math.max(44, 48 * u)}px`,
              fontSize: "15px",
            }}
          >
            {addedFeedback ? "تمت الإضافة" : "أضف للسلة"}
          </button>

          <div
            className="inline-flex items-center border border-[rgba(36,27,21,0.35)] shrink-0"
            style={{ height: `${Math.max(44, 48 * u)}px` }}
          >
            <button
              type="button"
              onClick={() => onChangeQty(Math.max(1, qty - 1))}
              aria-label="تقليل الكمية"
              className="w-10 h-full flex items-center justify-center hover:bg-[rgba(230,208,200,0.45)]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-8 text-center text-[14px] tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => onChangeQty(qty + 1)}
              aria-label="زيادة الكمية"
              className="w-10 h-full flex items-center justify-center hover:bg-[rgba(230,208,200,0.45)]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Size Selector */}
      <div className="space-y-3">
        <p className="text-[13px] text-[var(--display)] font-medium">اختر الحجم</p>
        <div className="flex items-center gap-3 flex-wrap">
          {([30, 50, 100] as BottleSize[]).map((size) => {
            const active = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => onSelectSize(size)}
                className={`rounded-full font-ui text-[14px] transition-all whitespace-nowrap ${
                  active
                    ? "border border-[var(--ink)] px-6 py-2 text-[var(--ink)] font-medium"
                    : "border border-transparent px-4 py-2 text-[rgba(36,27,21,0.65)] hover:text-[var(--ink)]"
                }`}
              >
                {getSizeLabel(size)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px w-full bg-[rgba(36,27,21,0.42)]" />

      {/* Notes */}
      <div className="space-y-2.5">
        <p className="text-[13px] text-[var(--display)] font-medium">المكونات</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-[var(--ink)]">
          {product.notes.map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
      </div>

      <div className="h-px w-full bg-[rgba(36,27,21,0.42)]" />

      {/* Poetic 4-line copy */}
      <div className="space-y-1 text-[15px] leading-[1.7] text-[var(--ink)]">
        {product.copy.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>

      {/* Five small switcher ovals */}
      <div className="flex items-center gap-3.5 pt-1 flex-wrap">
        {SMALL_SWITCHER_IDS.map((id) => {
          const item = PRODUCTS.find((p) => p.id === id);
          if (!item) return null;
          const active = item.id === product.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSwitchProduct(item.id)}
              aria-label={`التبديل إلى ${item.name}`}
              className="p-[3px] transition-all"
              style={{
                borderRadius: "50%",
                border: active ? "1px solid var(--ink)" : "1px solid transparent",
              }}
            >
              <div
                className="overflow-hidden bg-[var(--oval)]"
                style={{
                  width: `${isMobile ? 54 : Math.max(54, 68 * u)}px`,
                  height: `${isMobile ? 76 : Math.max(76, 98 * u)}px`,
                  borderRadius: "50%",
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    backgroundImage: `url("${SHEETS[item.bottleSheet]}")`,
                    backgroundSize: "200% 200%",
                    backgroundPosition: getCellBgPosition(item.cell),
                    transform: "scale(1.18) translateY(-3%)",
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* More products from the same family */}
      {sameFamilyProducts.length > 0 && (
        <div className="pt-4 border-t border-[rgba(36,27,21,0.22)] space-y-3">
          <p className="text-[13px] text-[var(--display)] font-medium">
            إصدارات أخرى من نفس النوع ({product.familyLabel})
          </p>
          <div className="space-y-2.5">
            {sameFamilyProducts.slice(0, 4).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-[rgba(36,27,21,0.1)]"
              >
                <button
                  type="button"
                  onClick={() => onSwitchProduct(p.id)}
                  className="flex items-center gap-3 text-right min-w-0"
                >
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
                    <div className="font-ruqaa text-[18px] text-[var(--display)] truncate">
                      {p.name}
                    </div>
                    <div className="text-[12px] text-[rgba(36,27,21,0.65)] tabular-nums">
                      {formatEGP(p.price)} · ٥٠ مل
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={(e) => onQuickAdd(p, e)}
                  className="shrink-0 px-3 py-1 rounded-full border border-[rgba(36,27,21,0.35)] text-[12px] transition-colors whitespace-nowrap hover:bg-[var(--display)] hover:border-[var(--display)] hover:text-[var(--page)]"
                  style={{
                    backgroundColor: quickAddedId === p.id ? "var(--display)" : "transparent",
                    color: quickAddedId === p.id ? "var(--page)" : "var(--ink)",
                  }}
                >
                  {quickAddedId === p.id ? "أُضيف" : "+ أضف"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Craft & Egyptian Delivery Details */}
      <div className="space-y-4 pt-3 text-[13px] leading-[1.7] text-[rgba(36,27,21,0.85)]">
        <div>
          <p className="font-medium text-[var(--display)] mb-1">
            صُنع في دفعات صغيرة
          </p>
          <p>
            تُصبّ كل زجاجة يدوياً وتُعتّق لمدة ستة أسابيع كاملة ثم تُختم بسدادة
            زجاجية تحفظ نقاء الرائحة وثباتها.
          </p>
        </div>
        <div>
          <p className="font-medium text-[var(--display)] mb-1">
            التوصيل والدفع في مصر
          </p>
          <p>
            يصل طلبك خلال ٢ إلى ٤ أيام عمل داخل القاهرة والجيزة والإسكندرية وجميع
            المحافظات مع عينة ٢ مل مجانية للتجربة قبل فتح العبوة. متاح الدفع عند
            الاستلام، إنستاباي، المحافظ الإلكترونية، بطاقات ميزة والبطاقات البنكية،
            والتقسيط.
          </p>
        </div>
      </div>
    </div>
  );
}
