"use client";

import { useEffect, useRef } from "react";

const MAX_DEG = 6;
const STIFFNESS = 170;
const DAMPING = 14;

/**
 * Tilts its child toward the pointer, driven by a damped spring so it overshoots and settles.
 * Off for touch-only devices and reduced motion.
 */
export function Tilt({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    const vel = { x: 0, y: 0 };
    let raf = 0;
    let last = 0;

    const step = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 1 / 30);
      last = now;
      for (const k of ["x", "y"] as const) {
        const force = STIFFNESS * (target[k] - pos[k]) - DAMPING * vel[k];
        vel[k] += force * dt;
        pos[k] += vel[k] * dt;
      }
      el.style.transform = `perspective(900px) rotateX(${pos.y.toFixed(2)}deg) rotateY(${pos.x.toFixed(2)}deg)`;
      const settled =
        Math.abs(target.x - pos.x) < 0.01 && Math.abs(target.y - pos.y) < 0.01 && Math.abs(vel.x) + Math.abs(vel.y) < 0.01;
      raf = settled ? 0 : requestAnimationFrame(step);
    };
    const kick = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 2 * MAX_DEG;
      target.y = -((e.clientY - r.top) / r.height - 0.5) * 2 * MAX_DEG;
      kick();
    };
    const leave = () => {
      target.x = 0;
      target.y = 0;
      kick();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </div>
  );
}
