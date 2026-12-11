"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const DIGITS = "0123456789";

/**
 * Rolls a formatted number ("126 kg", "€510", "90.5%") into place digit by digit, with a springy
 * overshoot, when it scrolls into view. Non-digit characters stay put. The server renders the final
 * value; screen readers always get the plain text.
 */
export function RollingNumber({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [rolled, setRolled] = useState(true);
  const seen = useRef(false);

  useIsoLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || seen.current) return;
    setRolled(false);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.current = true;
        io.disconnect();
        requestAnimationFrame(() => setRolled(true));
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const chars = [...text];
  let digitIndex = 0;
  return (
    <span ref={ref} className={`inline-flex items-baseline ${className ?? ""}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex overflow-hidden leading-none" style={{ paddingBlock: "0.08em" }}>
        {chars.map((ch, i) => {
          const d = DIGITS.indexOf(ch);
          if (d === -1) {
            return (
              <span key={i} className="whitespace-pre">
                {ch}
              </span>
            );
          }
          const order = digitIndex++;
          return (
            // The invisible final digit sets the column width, so spacing stays natural.
            <span key={i} className="relative inline-block h-[1em] overflow-hidden">
              <span className="invisible">{ch}</span>
              <span
                className="absolute inset-x-0 top-0 flex flex-col items-center"
                style={{
                  transform: `translateY(-${(rolled ? d : 0) * 10}%)`,
                  transition: `transform ${900 + order * 120}ms var(--spring) ${order * 70}ms`,
                }}
              >
                {DIGITS.split("").map((n) => (
                  <span key={n} className="block h-[1em]">
                    {n}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
