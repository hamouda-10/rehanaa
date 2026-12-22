import { BottleSize, Product } from "../data/catalog";

const SIZE_MULTIPLIERS: Record<BottleSize, number> = {
  30: 0.6,
  50: 1,
  100: 1.6,
};

export function getSizePrice(basePrice: number, size: BottleSize): number {
  const raw = basePrice * SIZE_MULTIPLIERS[size];
  return Math.round(raw / 50) * 50;
}

export function formatEGP(amount: number): string {
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${formatted} ج.م`;
}

export function getSizeLabel(size: BottleSize): string {
  return `${size} مل`;
}

export function getOrderedProducts(
  products: Product[],
  leftId: number,
  rightId: number
): Product[] {
  const priority = [leftId, rightId, 4, 5, 3];
  const seen = new Set<number>();
  const ordered: Product[] = [];

  for (const id of priority) {
    const found = products.find((p) => p.id === id);
    if (found && !seen.has(found.id)) {
      seen.add(found.id);
      ordered.push(found);
    }
  }

  for (const p of products) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      ordered.push(p);
    }
  }

  return ordered;
}

// Exact coin-turn exponential easing curves from spec
const EXP_IN_DENOM = 1 - Math.exp(-5.3);
export function easeCoinClose(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return (Math.exp(5.3 * (t - 1)) - Math.exp(-5.3)) / EXP_IN_DENOM;
}

const EXP_OUT_DENOM = 1 - Math.exp(-6.4);
export function easeCoinOpen(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return (1 - Math.exp(-6.4 * t)) / EXP_OUT_DENOM;
}

export function getStretchAmount(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return Math.pow(Math.sin(Math.PI * Math.pow(t, 0.93)), 1.4);
}
