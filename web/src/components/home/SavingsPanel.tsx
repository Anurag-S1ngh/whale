"use client";

import { useState } from "react";
import { CountUp } from "@/components/CountUp";

type Totals = { kg: number; items: number; co2: number; eur: number };

/** White calculator panel: switch the savings between per week and the whole replay period. */
export function SavingsPanel({ perWeek, total, days }: { perWeek: Totals; total: Totals; days: number }) {
  const [mode, setMode] = useState<"week" | "total">("week");
  const t = mode === "week" ? perWeek : total;

  return (
    <div className="panel p-5">
      <div role="radiogroup" aria-label="Period" className="inline-flex rounded-full bg-surface p-1">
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
            className={`min-h-9 rounded-full px-4 text-sm font-semibold transition-colors ${
              mode === k ? "bg-forest text-bright" : "text-forest hover:bg-tint"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm font-semibold text-body">Food saved</p>
      <p className="mt-1 text-[44px] text-forest">
        <CountUp key={`kg-${mode}`} value={t.kg} format="kg" className="figure" />
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-body">Items</dt>
          <dd className="figure mt-1 text-lg text-ink">
            <CountUp key={`i-${mode}`} value={t.items} />
          </dd>
        </div>
        <div>
          <dt className="text-body">CO₂e</dt>
          <dd className="figure mt-1 text-lg text-ink">
            <CountUp key={`c-${mode}`} value={t.co2} format="kg" />
          </dd>
        </div>
        <div>
          <dt className="text-body">Profit</dt>
          <dd className="figure mt-1 text-lg text-ink">
            <CountUp key={`e-${mode}`} value={t.eur} format="eur" />
          </dd>
        </div>
      </dl>
    </div>
  );
}
