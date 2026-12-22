import { useEffect, useRef } from "react";

interface RingCursorProps {
  size: number;
  disabled?: boolean;
}

export function RingCursor({ size, disabled = false }: RingCursorProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    targetX: -200,
    targetY: -200,
    x: -200,
    y: -200,
    scaleX: 1,
    scaleY: 1,
    targetScaleX: 1,
    targetScaleY: 1,
    pressed: false,
    visible: false,
    wheelTimer: 0 as number | undefined,
    lastTime: performance.now(),
  });

  useEffect(() => {
    if (disabled) return;
    const finePointer =
      window.matchMedia("(pointer: fine)").matches &&
      window.matchMedia("(hover: hover)").matches;
    if (!finePointer) return;

    const st = stateRef.current;

    const onMove = (e: PointerEvent) => {
      st.targetX = e.clientX;
      st.targetY = e.clientY;
      if (!st.visible) {
        st.x = e.clientX;
        st.y = e.clientY;
        st.visible = true;
      }
    };

    const onDown = () => {
      st.pressed = true;
      st.targetScaleX = 0.86;
      st.targetScaleY = 0.86;
    };

    const onUp = () => {
      st.pressed = false;
      st.targetScaleX = 1;
      st.targetScaleY = 1;
    };

    const onLeave = () => {
      st.visible = false;
    };

    const onWheel = () => {
      if (!st.pressed) {
        st.targetScaleX = 0.92;
        st.targetScaleY = 1.55;
      }
      if (st.wheelTimer) window.clearTimeout(st.wheelTimer);
      st.wheelTimer = window.setTimeout(() => {
        if (!st.pressed) {
          st.targetScaleX = 1;
          st.targetScaleY = 1;
        }
      }, 190);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("wheel", onWheel, { passive: true });

    let rafId = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - st.lastTime) / 1000));
      st.lastTime = now;

      const followAlpha = 1 - Math.exp(-dt / 0.045);
      const shapeAlpha = 1 - Math.exp(-dt / 0.07);

      st.x += (st.targetX - st.x) * followAlpha;
      st.y += (st.targetY - st.y) * followAlpha;
      st.scaleX += (st.targetScaleX - st.scaleX) * shapeAlpha;
      st.scaleY += (st.targetScaleY - st.scaleY) * shapeAlpha;

      const el = elRef.current;
      if (el) {
        const w = size * st.scaleX;
        const h = size * st.scaleY;
        el.style.opacity = st.visible ? "1" : "0";
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.transform = `translate3d(${st.x - w / 2}px, ${st.y - h / 2}px, 0)`;
        el.style.backgroundColor = st.pressed
          ? "var(--cursor-fill)"
          : "transparent";
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (st.wheelTimer) window.clearTimeout(st.wheelTimer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("wheel", onWheel);
    };
  }, [size, disabled]);

  if (disabled) return null;

  return (
    <div
      ref={elRef}
      aria-hidden="true"
      className="fixed top-0 left-0 pointer-events-none z-[120]"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "9999px",
        border: "2px solid var(--cursor-ring)",
        opacity: 0,
        willChange: "transform, width, height, opacity",
        transition: "background-color 0.14s ease, opacity 0.15s ease",
      }}
    />
  );
}
