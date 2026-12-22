import { useEffect, useState } from "react";

export type LayoutMode = "wide" | "tablet" | "phone";

export interface ViewportMetrics {
  width: number;
  height: number;
  mode: LayoutMode;
  u: number;
  X: number;
  isTouch: boolean;
  reducedMotion: boolean;
}

function computeMetrics(): ViewportMetrics {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = width / Math.max(1, height);
  const mode: LayoutMode = ratio >= 1.12 ? "wide" : width >= 600 ? "tablet" : "phone";
  const u = Math.min(width / 1440, height / 848);
  const X = width / 1440;
  const isTouch =
    window.matchMedia("(hover: none)").matches ||
    window.matchMedia("(pointer: coarse)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return { width, height, mode, u, X, isTouch, reducedMotion };
}

export function useViewportLayout(isTransitioning = false): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(() =>
    typeof window !== "undefined"
      ? computeMetrics()
      : {
          width: 1440,
          height: 848,
          mode: "wide",
          u: 1,
          X: 1,
          isTouch: false,
          reducedMotion: false,
        }
  );

  useEffect(() => {
    let timer: number | null = null;
    let pending = false;

    const flush = () => {
      timer = null;
      if (isTransitioning) {
        pending = true;
        return;
      }
      pending = false;
      setMetrics(computeMetrics());
    };

    const handleResize = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(flush, 60);
    };

    window.addEventListener("resize", handleResize);
    if (!isTransitioning && pending) {
      flush();
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => setMetrics(computeMetrics());
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("resize", handleResize);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [isTransitioning]);

  return metrics;
}
