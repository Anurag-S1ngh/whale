"use client";

import { useState } from "react";
import { RollingNumber } from "@/components/motion/RollingNumber";

type Totals = { kg: string; items: string; co2: string; eur: string };

/** Interface fragment: switch the savings between per week and the whole replay period. */
export function SavingsPanel({ perWeek, total, days }: { perWeek: Totals; total: Totals; days: number }) {
  const [mode, setMode] = useState<"week" | "total">("week");
  const t = mode === "week" ? perWeek : total;

  return (
    <div className="ui p-4">
      <div role="radiogroup" aria-label="Period" className="flex rounded-full bg-cream p-1">
        {(
          [
            ["week", "Per week"],
            ["total", `${days} days`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={mode === k}
            onClick={() => setMode(k)}
            className={`pill min-h-10 flex-1 px-3 text-sm ${mode === k ? "bg-white text-ink shadow-soft" : "text-body"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-cream-2 px-1 py-3">
          <dt className="text-[13px] text-body">Items</dt>
          <dd className="figure mt-1 text-lg text-ink">
            <RollingNumber text={t.items} />
          </dd>
        </div>
        <div className="rounded-2xl bg-cream-2 px-1 py-3">
          <dt className="text-[13px] text-body">CO₂e</dt>
          <dd className="figure mt-1 text-lg text-ink">
            <RollingNumber text={t.co2} />
          </dd>
        </div>
        <div className="rounded-2xl bg-cream-2 px-1 py-3">
          <dt className="text-[13px] text-body">Profit</dt>
          <dd className="figure mt-1 text-lg text-ink">
            <RollingNumber text={t.eur} />
          </dd>
        </div>
      </dl>
      <p className="sr-only" aria-live="polite">
        {mode === "week" ? "Per week" : `Over ${days} days`}: {t.kg} of food saved
      </p>
      <p className="mt-3 text-center text-[13px] text-body">
        Food saved <span className="figure text-base text-ink">{t.kg}</span>
      </p>
    </div>
  );
}
