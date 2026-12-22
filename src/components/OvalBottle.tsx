import React, { useEffect, useId, useRef, useState } from "react";
import { getCellBgPosition, Product, SHEETS } from "../data/catalog";
import { easeCoinClose, easeCoinOpen, formatEGP } from "../utils/format";

interface OvalBottleProps {
  product: Product;
  width: number;
  height: number;
  u: number;
  isTouch: boolean;
  reducedMotion: boolean;
  showPrice?: boolean;
  pricePosition?: "below" | "side-inner";
  sideAlign?: "left" | "right";
  showFamily?: boolean;
  alwaysShowName?: boolean;
  nameFontSize?: number;
  nameOffset?: number;
  priceFontSize?: number;
  useHeroImage?: boolean;
  interactive?: boolean;
  isTouchActive?: boolean;
  onTouchActivate?: () => void;
  onSelect?: (product: Product) => void;
  onQuickAdd?: (product: Product, e: React.MouseEvent) => void;
  showQuickAdd?: boolean;
  isQuickAdded?: boolean;
  forceIngredient?: boolean;
  zIndex?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function OvalBottle({
  product,
  width,
  height,
  u,
  isTouch,
  reducedMotion,
  showPrice = true,
  pricePosition = "below",
  sideAlign = "right",
  showFamily = true,
  alwaysShowName = false,
  nameFontSize,
  nameOffset,
  priceFontSize,
  useHeroImage = false,
  interactive = true,
  isTouchActive = false,
  onTouchActivate,
  onSelect,
  onQuickAdd,
  showQuickAdd = false,
  isQuickAdded = false,
  forceIngredient = false,
  zIndex = 2,
  className = "",
  style,
}: OvalBottleProps) {
  const uniqueId = useId().replace(/:/g, "");
  const [displayedProduct, setDisplayedProduct] = useState<Product>(product);
  const [showIngredient, setShowIngredient] = useState<boolean>(forceIngredient);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(false);

  const discRef = useRef<HTMLDivElement | null>(null);
  const flipRafRef = useRef<number>(0);
  const flipStateRef = useRef({
    showingBack: forceIngredient,
    scaleY: 1,
  });
  const activeProductIdRef = useRef<number>(product.id);

  const activeReveal = alwaysShowName || isHovered || isFocused || isTouchActive || forceIngredient;

  const runCoinFlip = (targetBack: boolean, nextProduct?: Product) => {
    if (reducedMotion) {
      flipStateRef.current.showingBack = targetBack;
      flipStateRef.current.scaleY = 1;
      setShowIngredient(targetBack);
      if (nextProduct) setDisplayedProduct(nextProduct);
      if (discRef.current) discRef.current.style.transform = "scaleY(1)";
      return;
    }

    cancelAnimationFrame(flipRafRef.current);
    const startScale = flipStateRef.current.scaleY;
    const closeDuration = 250;
    const openDuration = 420;
    const startTime = performance.now();
    let swapped = false;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      if (elapsed < closeDuration) {
        const t = elapsed / closeDuration;
        const e = easeCoinClose(t);
        const s = startScale + (0.012 - startScale) * e;
        flipStateRef.current.scaleY = s;
        if (discRef.current) {
          discRef.current.style.transform = `scaleY(${s})`;
        }
        flipRafRef.current = requestAnimationFrame(animate);
      } else {
        if (!swapped) {
          swapped = true;
          flipStateRef.current.showingBack = targetBack;
          setShowIngredient(targetBack);
          if (nextProduct) setDisplayedProduct(nextProduct);
        }
        const openElapsed = elapsed - closeDuration;
        if (openElapsed < openDuration) {
          const t = openElapsed / openDuration;
          const e = easeCoinOpen(t);
          const s = 0.2 + (1 - 0.2) * e;
          flipStateRef.current.scaleY = s;
          if (discRef.current) {
            discRef.current.style.transform = `scaleY(${s})`;
          }
          flipRafRef.current = requestAnimationFrame(animate);
        } else {
          flipStateRef.current.scaleY = 1;
          if (discRef.current) {
            discRef.current.style.transform = "scaleY(1)";
          }
        }
      }
    };

    flipRafRef.current = requestAnimationFrame(animate);
  };

  // Trigger coin flip when product prop changes externally (e.g. Product view switcher or filter swap)
  useEffect(() => {
    if (product.id !== activeProductIdRef.current) {
      activeProductIdRef.current = product.id;
      runCoinFlip(forceIngredient, product);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  // Trigger coin flip on hover/focus/touch reveal when interactive
  useEffect(() => {
    if (!interactive || alwaysShowName) return;
    const shouldShowIngredient = isHovered || isFocused || isTouchActive || forceIngredient;
    if (shouldShowIngredient !== flipStateRef.current.showingBack) {
      runCoinFlip(shouldShowIngredient);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHovered, isFocused, isTouchActive, forceIngredient, interactive, alwaysShowName]);

  useEffect(() => {
    return () => cancelAnimationFrame(flipRafRef.current);
  }, []);

  const computedNameSize = nameFontSize ?? Math.max(18, 34 * u);
  const computedNameOffset = nameOffset ?? Math.max(14, 22 * u);
  const computedPriceSize = priceFontSize ?? Math.max(14, 22 * u);
  const familySize = Math.max(11, 14 * u);

  // Upper elliptical arc path centered over the top of the oval for connected Arabic Ruq'ah
  const rx = width / 2 + computedNameOffset;
  const ry = height / 2 + computedNameOffset;
  const padX = Math.max(140, width * 0.55);
  const padY = Math.max(90, computedNameSize * 2.6 + computedNameOffset);
  const svgW = width + padX * 2;
  const svgH = height + padY * 2;
  const cx = svgW / 2;
  const cy = svgH / 2;

  // Arc from bottom-left clockwise around the top to bottom-right so Arabic reads right-to-left seamlessly along the top
  const arcPath = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy}`;

  const bottleBgUrl =
    useHeroImage && displayedProduct.usesHero
      ? SHEETS.hero
      : SHEETS[displayedProduct.bottleSheet];
  const ingredientBgUrl = SHEETS[displayedProduct.ingredientSheet];
  const cellPos = getCellBgPosition(displayedProduct.cell);

  const bottleIsHero = useHeroImage && displayedProduct.usesHero;
  const bottleStyle: React.CSSProperties = bottleIsHero
    ? {
        backgroundImage: `url("${bottleBgUrl}")`,
        backgroundSize: "100% 100%",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        transform: `scale(1.04) translateY(-2%)`,
      }
    : {
        backgroundImage: `url("${bottleBgUrl}")`,
        backgroundSize: "200% 200%",
        backgroundPosition: cellPos,
        backgroundRepeat: "no-repeat",
        transform: `scale(${displayedProduct.zoom}) translate(${displayedProduct.shiftX * 100}%, ${displayedProduct.shiftY * 100}%)`,
      };

  const ingredientStyle: React.CSSProperties = {
    backgroundImage: `url("${ingredientBgUrl}")`,
    backgroundSize: "200% 200%",
    backgroundPosition: cellPos,
    backgroundRepeat: "no-repeat",
    transform: `scale(1.04) translateY(2%)`,
  };

  const handleClick = (e: React.MouseEvent) => {
    if (!interactive) return;
    if (isTouch && !alwaysShowName && !isTouchActive) {
      e.preventDefault();
      e.stopPropagation();
      onTouchActivate?.();
      return;
    }
    onSelect?.(product);
  };

  const elevatedZ = activeReveal && !alwaysShowName ? Math.max(zIndex, 40) : zIndex;

  return (
    <div
      className={`relative select-none ${className}`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        zIndex: elevatedZ,
        ...style,
      }}
      onMouseEnter={() => {
        if (!isTouch && interactive) setIsHovered(true);
      }}
      onMouseLeave={() => {
        if (!isTouch && interactive) setIsHovered(false);
      }}
    >
      {/* Curved Ruq'ah product name arcing above the oval */}
      <svg
        width={svgW}
        height={svgH}
        viewBox={`0 0 ${svgW} ${svgH}`}
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          left: `${-padX}px`,
          top: `${-padY}px`,
          overflow: "visible",
          opacity: activeReveal ? 1 : 0,
          transform: activeReveal ? "translateY(0) scale(1)" : "translateY(10px) scale(0.96)",
          transition: reducedMotion
            ? "none"
            : alwaysShowName
            ? "opacity 0.5s var(--ease-arc), transform 0.85s var(--ease-arc)"
            : activeReveal
            ? "opacity 0.35s var(--ease-name), transform 0.68s var(--ease-name)"
            : "opacity 0.25s ease, transform 0.45s var(--ease-name)",
        }}
      >
        <defs>
          <path id={`oval-arc-${uniqueId}`} d={arcPath} fill="none" />
        </defs>
        <text
          fill="var(--display)"
          direction="rtl"
          unicodeBidi="embed"
          textAnchor="middle"
          className="font-ruqaa"
          style={{
            fontSize: `${computedNameSize}px`,
            fontWeight: 700,
          }}
        >
          <textPath
            href={`#oval-arc-${uniqueId}`}
            startOffset="50%"
            textAnchor="middle"
          >
            {displayedProduct.name}
          </textPath>
        </text>
      </svg>

      {/* Family label rising from behind a mask above the curved name */}
      {showFamily && !alwaysShowName && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 overflow-hidden whitespace-nowrap"
          style={{
            top: `${-(computedNameOffset + computedNameSize * 1.45 + familySize + 8)}px`,
            height: `${familySize + 10}px`,
          }}
        >
          <span
            className="block font-ui text-[var(--ink)] font-medium"
            style={{
              fontSize: `${familySize}px`,
              lineHeight: 1.2,
              transform: activeReveal ? "translateY(0)" : "translateY(110%)",
              opacity: activeReveal ? 0.9 : 0,
              transition: reducedMotion
                ? "none"
                : activeReveal
                ? "transform 0.3s ease-out 0.18s, opacity 0.3s ease-out 0.18s"
                : "transform 0.28s ease-in, opacity 0.25s ease-in",
            }}
          >
            {displayedProduct.familyLabel}
          </span>
        </div>
      )}

      {/* The true ellipse disc button */}
      <button
        type="button"
        onClick={handleClick}
        onFocus={() => {
          if (interactive && !isTouch) setIsFocused(true);
        }}
        onBlur={() => setIsFocused(false)}
        aria-label={`${product.name} — ${formatEGP(product.price)}`}
        className={`oval-btn relative block w-full h-full border-0 p-0 bg-transparent ${
          interactive ? "pointer-events-auto" : "pointer-events-none"
        }`}
        style={{
          borderRadius: "50%",
        }}
      >
        <div
          ref={discRef}
          className="relative w-full h-full overflow-hidden"
          style={{
            borderRadius: "50%",
            backgroundColor: "var(--oval)",
            transformOrigin: "center center",
            willChange: "transform",
          }}
        >
          {/* Bottle layer (front) */}
          <div
            className="absolute inset-0"
            style={{
              ...bottleStyle,
              opacity: showIngredient ? 0 : 1,
            }}
          />
          {/* Ingredient close-up layer (back) */}
          <div
            className="absolute inset-0"
            style={{
              ...ingredientStyle,
              opacity: showIngredient ? 1 : 0,
            }}
          />
        </div>
      </button>

      {/* Price below or beside the oval */}
      {showPrice && pricePosition === "below" && (
        <div
          className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 whitespace-nowrap"
          style={{
            top: `${height + Math.max(8, 13 * u)}px`,
          }}
        >
          <span
            className="font-ruqaa tabular-nums text-[var(--ink)] leading-none"
            style={{
              fontSize: `${computedPriceSize}px`,
            }}
          >
            {formatEGP(product.price)}
          </span>
          {showQuickAdd && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd?.(product, e);
              }}
              className="font-ui text-[12px] px-3 py-1 rounded-full border border-[rgba(36,27,21,0.35)] text-[var(--ink)] transition-colors hover:border-[var(--display)] hover:bg-[var(--display)] hover:text-[var(--page)] whitespace-nowrap"
              style={{
                backgroundColor: isQuickAdded ? "var(--display)" : "transparent",
                color: isQuickAdded ? "var(--page)" : "var(--ink)",
                borderColor: isQuickAdded ? "var(--display)" : "rgba(36,27,21,0.35)",
              }}
            >
              {isQuickAdded ? "أُضيف" : "+ للسلة"}
            </button>
          )}
        </div>
      )}

      {showPrice && pricePosition === "side-inner" && (
        <div
          className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap font-ruqaa tabular-nums text-[var(--ink)]"
          style={{
            fontSize: `${computedPriceSize}px`,
            [sideAlign === "right" ? "right" : "left"]: `calc(100% + 12px)`,
          }}
        >
          {formatEGP(product.price)}
        </div>
      )}
    </div>
  );
}
