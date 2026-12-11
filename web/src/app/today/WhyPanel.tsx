"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DayItem, DayPlan } from "@/lib/types";
import { eur, int, pct, productName } from "@/lib/format";

export function WhyPanel({ item, plan, clock, closed }: { item: DayItem; plan: DayPlan; clock: number; closed: boolean }) {
  const penalty = item.price * plan.params.waste_penalty;
  const over = item.cost + penalty;
  const under = item.price - item.cost;
  const f = item.forecast;

  const lo = Math.min(f.values[0], item.habit.bake, closed ? item.actual_demand : Infinity);
  const hi = Math.max(f.values[f.values.length - 1], item.habit.bake, closed ? item.actual_demand : 0);
  const span = Math.max(hi - lo, 1);
  const x = (v: number) => `${((v - lo) / span) * 100}%`;

  const data = plan.hours.map((h, i) => ({
    hour: `${h}`,
    demand: h < clock ? item.hourly_demand[i] : null,
    proof: h < clock ? item.proof.stock[i] : null,
    habit: h < clock ? item.habit.stock[i] : null,
  }));

  return (
    <section className="rounded-xl border border-line bg-card p-5" aria-labelledby="why">
      <div className="flex items-baseline justify-between">
        <h2 id="why" className="font-serif text-lg">
          Why {productName(item.article)}?
        </h2>
        <span className="num text-sm text-ink-2">{eur(item.price, 2)} each</span>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-ink-2">
        A leftover costs <span className="num text-ink">{eur(over, 2)}</span> (
        <span className="num">{eur(item.cost, 2)}</span> to bake
        {penalty > 0 && (
          <>
            {" "}
            + <span className="num">{eur(penalty, 2)}</span> waste penalty
          </>
        )}
        ). A missed sale costs <span className="num text-ink">{eur(under, 2)}</span> in lost margin. So Proof bakes up to
        the point where demand is that high or lower on{" "}
        <span className="num text-ink">{pct(item.critical_ratio)}</span> of days like this one, and spreads the baking
        across the day.
      </p>

      <div className="mt-5">
        <div className="relative h-8" role="img" aria-label={`Likely ${int(f.low)} to ${int(f.high)}, median ${int(f.median)}`}>
          <div
            className="absolute top-2.5 h-3 rounded-full bg-paper-2"
            style={{ left: x(f.values[0]), width: `calc(${x(f.values[f.values.length - 1])} - ${x(f.values[0])})` }}
          />
          <div
            className="absolute top-2.5 h-3 rounded-full bg-crust-soft"
            style={{ left: x(f.low), width: `calc(${x(f.high)} - ${x(f.low)})` }}
          />
          <Tick at={x(item.habit.bake)} cls="bg-ink-2" dashed />
          <Tick at={x(f.median)} cls="bg-ink" />
          <Tick at={x(item.full_day_bake)} cls="bg-crust" wide />
          {closed && <Tick at={x(item.actual_demand)} cls="bg-sage" wide />}
        </div>
        <ul className="num mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <Key cls="bg-ink" label="likely" value={int(f.median)} />
          <Key cls="bg-crust" label="Proof, whole day" value={int(item.full_day_bake)} />
          <Key cls="bg-ink-2" label="habit" value={int(item.habit.bake)} />
          {closed ? (
            <Key cls="bg-sage" label="actual demand" value={int(item.actual_demand)} />
          ) : (
            <li className="text-ink-2">actual: at closing</li>
          )}
        </ul>
        <p className="mt-3 text-xs text-ink-2">
          Shaded: 80% likely range ({int(f.low)} to {int(f.high)}). At opening Proof bakes only part of its whole-day
          level.
          {item.sold_out_in_data && " This product sold out in the real shop that day, so its demand was estimated."}
        </p>
      </div>

      <div className="mt-5 h-44" aria-label="Hourly demand and stock on the shelf">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "var(--ink-2)" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "var(--ink-2)" }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", fontSize: 12 }}
              formatter={(v, n) => [typeof v === "number" ? v.toFixed(0) : v, String(n)]}
              labelFormatter={(l) => `${l}:00`}
            />
            <Bar dataKey="demand" name="Customers wanting it" fill="var(--paper-2)" isAnimationActive={false} />
            <Line
              dataKey="habit"
              name="On shelf, habit"
              stroke="var(--ink-2)"
              strokeDasharray="4 3"
              dot={false}
              isAnimationActive={false}
            />
            <Line dataKey="proof" name="On shelf, Proof" stroke="var(--crust)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-2">
        <Legend swatch="bg-paper-2" label="Customers wanting it, per hour" />
        <Legend swatch="bg-crust" label="On shelf with Proof" />
        <Legend swatch="bg-ink-2" label="On shelf with habit (dashed)" />
      </div>
    </section>
  );
}

function Tick({ at, cls, wide, dashed }: { at: string; cls: string; wide?: boolean; dashed?: boolean }) {
  return (
    <div
      className={`absolute top-0 h-8 -translate-x-1/2 ${wide ? "w-1" : "w-0.5"} ${cls} ${dashed ? "opacity-60" : ""}`}
      style={{ left: at }}
    />
  );
}

function Key({ cls, label, value }: { cls: string; label: string; value: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-1 ${cls}`} />
      <span className="text-ink-2">{label}</span> <span className="text-ink">{value}</span>
    </li>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-sm ${swatch}`} />
      {label}
    </span>
  );
}
