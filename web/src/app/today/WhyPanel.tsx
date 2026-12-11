"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DayItem, DayPlan } from "@/lib/types";
import { eur, int, pct, productName } from "@/lib/format";

export function WhyPanel({
  item,
  plan,
  clock,
  closed,
}: {
  item: DayItem;
  plan: DayPlan;
  clock: number;
  closed: boolean;
}) {
  const penalty = item.price * plan.params.waste_penalty;
  const over = item.cost + penalty;
  const under = item.price - item.cost;
  const f = item.forecast;

  // One shared scale from 0, so every row is comparable and distances are honest.
  const top = Math.max(f.high, item.full_day_bake, item.habit.bake, closed ? item.actual_demand : 0);
  const max = Math.max(5, Math.ceil((top * 1.08) / 5) * 5);
  const x = (v: number) => `${Math.min(Math.max(v / max, 0), 1) * 100}%`;
  const band = { left: x(f.low), width: `calc(${x(f.high)} - ${x(f.low)})` };

  const data = plan.hours.map((h, i) => ({
    hour: `${h}`,
    demand: h < clock ? item.hourly_demand[i] : null,
    proof: h < clock ? item.proof.stock[i] : null,
    habit: h < clock ? item.habit.stock[i] : null,
  }));

  return (
    <section className="card p-6" aria-labelledby="why">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="why" className="heading text-[22px]">
          Why {productName(item.article)}?
        </h2>
        <span className="figure rounded-full bg-white px-3 py-1 text-base text-ink">{eur(item.price, 2)}</span>
      </div>

      <p className="mt-3 text-body">
        A leftover costs <strong className="num font-medium text-ink">{eur(over, 2)}</strong> ({eur(item.cost, 2)} to
        bake
        {penalty > 0 && <> + {eur(penalty, 2)} waste penalty</>}). A missed sale costs{" "}
        <strong className="num font-medium text-ink">{eur(under, 2)}</strong> in lost margin. So Whale bakes up to the
        point where demand is that high or lower on{" "}
        <strong className="num font-medium text-ink">{pct(item.critical_ratio)}</strong> of days like this one, and
        spreads the baking across the day.
      </p>

      <div className="ui mt-5 p-5">
        <p className="text-[13px] text-body">
          How many to bake today. The yellow band is the 80% likely range ({int(f.low)} to {int(f.high)}).
        </p>
        <ul className="mt-4 space-y-2.5">
          <Row label="Likely demand" value={int(f.median)} at={x(f.median)} band={band} marker="ring" />
          <Row
            label="Whale, whole day"
            value={int(item.full_day_bake)}
            at={x(item.full_day_bake)}
            band={band}
            marker="blue"
            strong
          />
          <Row label="Baker's habit" value={int(item.habit.bake)} at={x(item.habit.bake)} band={band} marker="grey" />
          <Row
            label="Actual demand"
            value={closed ? int(item.actual_demand) : "at closing"}
            at={closed ? x(item.actual_demand) : null}
            band={band}
            marker="green"
          />
        </ul>
        <div
          className="num mt-1 grid grid-cols-1 gap-3 text-[11px] text-body sm:grid-cols-[120px_1fr_72px]"
          aria-hidden="true"
        >
          <span className="hidden sm:block" />
          <span className="flex justify-between">
            <span>0</span>
            <span>{max}</span>
          </span>
          <span />
        </div>
        <p className="mt-4 text-[13px] text-body">
          At opening Whale bakes only part of its whole-day level.
          {item.sold_out_in_data && " This product sold out in the real shop that day, so its demand was estimated."}
        </p>
      </div>

      <div className="ui mt-3 p-4">
        <div className="h-44" aria-label="Hourly demand and stock on the shelf">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "var(--body)" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--body)" }} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "#fff",
                  border: "none",
                  borderRadius: 14,
                  fontSize: 12,
                  boxShadow: "var(--shadow-soft)",
                }}
                formatter={(v, n) => [typeof v === "number" ? v.toFixed(0) : v, String(n)]}
                labelFormatter={(l) => `${l}:00`}
              />
              <Bar
                dataKey="demand"
                name="Customers wanting it"
                fill="var(--yellow)"
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
              <Line
                dataKey="habit"
                name="On shelf, habit"
                stroke="var(--faint)"
                strokeDasharray="4 3"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                dataKey="proof"
                name="On shelf, Whale"
                stroke="var(--blue-ink)"
                strokeWidth={3}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-body">
          <Legend swatch="bg-yellow" label="Customers wanting it, per hour" />
          <Legend swatch="bg-blue-ink" label="On shelf with Whale" />
          <Legend swatch="bg-faint" label="On shelf with habit (dashed)" />
        </ul>
      </div>
    </section>
  );
}

const MARKERS = {
  ring: "bg-white ring-[3px] ring-ink ring-inset",
  blue: "bg-blue",
  grey: "bg-faint",
  green: "bg-green",
} as const;

/** One value on the shared scale: label, track with the likely band, marker, number. Labelled directly. */
function Row({
  label,
  value,
  at,
  band,
  marker,
  strong,
}: {
  label: string;
  value: string;
  at: string | null;
  band: { left: string; width: string };
  marker: keyof typeof MARKERS;
  strong?: boolean;
}) {
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-3 sm:grid-cols-[120px_1fr_72px]">
      <span className={`order-1 text-[13px] leading-tight ${strong ? "font-medium text-ink" : "text-body"}`}>
        {label}
      </span>
      {/* Phones: label and number on one line, full-width track below. Wider: one row. */}
      <span className="relative order-3 col-span-2 h-6 sm:order-2 sm:col-span-1" aria-hidden="true">
        <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-cream" />
        <span className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-yellow/70" style={band} />
        {at && (
          <span
            className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-soft ${MARKERS[marker]}`}
            style={{ left: at }}
          />
        )}
      </span>
      <span className={`order-2 text-right sm:order-3 ${at ? "figure text-lg text-ink" : "text-[13px] text-body"}`}>
        {value}
      </span>
    </li>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-full ${swatch}`} />
      {label}
    </li>
  );
}
