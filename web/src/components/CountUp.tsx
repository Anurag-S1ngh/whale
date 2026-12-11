"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

type Format = "int" | "pct" | "kg" | "eur" | "raw";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function render(v: number, format: Format, decimals: number) {
  switch (format) {
    case "pct":
      return `${(v * 100).toFixed(decimals)}%`;
    case "kg":
      return v >= 1000 ? `${(v / 1000).toFixed(1)} t` : `${Math.round(v).toLocaleString("en-US")} kg`;
    case "eur":
      return `€${v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
    case "int":
      return Math.round(v).toLocaleString("en-US");
    default:
      return v.toFixed(decimals);
  }
}

/**
 * Counts up from 0 when it scrolls into view. The server renders the final value, so it reads
 * correctly without JavaScript, and reduced-motion users see the final value straight away.
 */
export function CountUp({
  value,
  format = "int",
  decimals = 0,
  duration = 1100,
  className,
}: {
  value: number;
  format?: Format;
  decimals?: number;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  const done = useRef(false);

  useIsoLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    done.current = false;
    setShown(0);
  }, [value]);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || done.current) return;
        done.current = true;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min((now - start) / duration, 1);
          setShown(value * (1 - Math.pow(1 - t, 3)));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={className}>
      {/* Screen readers get the final value, not every frame. */}
      <span aria-hidden="true">{render(shown, format, decimals)}</span>
      <span className="sr-only">{render(value, format, decimals)}</span>
    </span>
  );
}
