"use client";

import { useEffect, useRef } from "react";

const EASE = 0.08; // fraction of the remaining distance covered each frame

/**
 * Horizontal mouse parallax. Writes an eased value in [-1, 1] to the CSS variable --mx on this
 * element; children with the .parallax-layer class shift by --mx × their --depth (in px).
 * Off for touch-only devices and reduced motion, where --mx simply stays 0.
 */
export function MouseParallax({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let target = 0;
    let current = 0;
    let raf = 0;

    const tick = () => {
      current += (target - current) * EASE;
      if (Math.abs(target - current) < 0.001) current = target;
      // Pieces drift away from the cursor, which reads as depth.
      el.style.setProperty("--mx", (-current).toFixed(4));
      raf = current === target ? 0 : requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      target = (e.clientX / window.innerWidth) * 2 - 1;
      kick();
    };
    const reset = () => {
      target = 0;
      kick();
    };

    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
