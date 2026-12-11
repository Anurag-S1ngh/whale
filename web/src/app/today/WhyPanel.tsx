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
    <section className="card p-6" aria-labelledby="why">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="why" className="heading text-[22px]">
          Why {productName(item.article)}?
        </h2>
        <span className="figure rounded-full bg-white px-3 py-1 text-base text-ink">{eur(item.price, 2)}</span>
      </div>

      <p className="mt-3 text-body">
        A leftover costs <strong className="num font-medium text-ink">{eur(over, 2)}</strong> ({eur(item.cost, 2)} to bake
        {penalty > 0 && <> + {eur(penalty, 2)} waste penalty</>}). A missed sale costs{" "}
        <strong className="num font-medium text-ink">{eur(under, 2)}</strong> in lost margin. So Proof bakes up to the point where demand is
        that high or lower on <strong className="num font-medium text-ink">{pct(item.critical_ratio)}</strong> of days like this one, and
        spreads the baking across the day.
      </p>

      <div className="ui mt-5 p-5">
        <div className="relative h-8" role="img" aria-label={`Likely ${int(f.low)} to ${int(f.high)}, median ${int(f.median)}`}>
          <div
            className="absolute top-2.5 h-3 rounded-full bg-cream"
            style={{ left: x(f.values[0]), width: `calc(${x(f.values[f.values.length - 1])} - ${x(f.values[0])})` }}
          />
          <div
            className="absolute top-2.5 h-3 rounded-full bg-yellow"
            style={{ left: x(f.low), width: `calc(${x(f.high)} - ${x(f.low)})` }}
          />
          <Tick at={x(item.habit.bake)} cls="bg-faint" />
          <Tick at={x(f.median)} cls="bg-ink" />
          <Tick at={x(item.full_day_bake)} cls="bg-blue" wide />
          {closed && <Tick at={x(item.actual_demand)} cls="bg-green" wide />}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          <Key cls="bg-ink" label="likely" value={int(f.median)} />
          <Key cls="bg-blue" label="Proof, whole day" value={int(item.full_day_bake)} />
          <Key cls="bg-faint" label="habit" value={int(item.habit.bake)} />
          {closed ? (
            <Key cls="bg-green" label="actual demand" value={int(item.actual_demand)} />
          ) : (
            <li className="text-body">actual: at closing</li>
          )}
        </ul>
        <p className="mt-3 text-[13px] text-body">
          Shaded: 80% likely range ({int(f.low)} to {int(f.high)}). At opening Proof bakes only part of its whole-day
          level.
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
                contentStyle={{ background: "#fff", border: "none", borderRadius: 14, fontSize: 12, boxShadow: "var(--shadow-soft)" }}
                formatter={(v, n) => [typeof v === "number" ? v.toFixed(0) : v, String(n)]}
                labelFormatter={(l) => `${l}:00`}
              />
              <Bar dataKey="demand" name="Customers wanting it" fill="var(--yellow)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              <Line
                dataKey="habit"
                name="On shelf, habit"
                stroke="var(--faint)"
                strokeDasharray="4 3"
                dot={false}
                isAnimationActive={false}
              />
              <Line dataKey="proof" name="On shelf, Proof" stroke="var(--blue-ink)" strokeWidth={3} dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-body">
          <Legend swatch="bg-yellow" label="Customers wanting it, per hour" />
          <Legend swatch="bg-blue-ink" label="On shelf with Proof" />
          <Legend swatch="bg-faint" label="On shelf with habit (dashed)" />
        </ul>
      </div>
    </section>
  );
}

function Tick({ at, cls, wide }: { at: string; cls: string; wide?: boolean }) {
  return <div className={`absolute top-0 h-8 -translate-x-1/2 rounded-full ${wide ? "w-1.5" : "w-1"} ${cls}`} style={{ left: at }} />;
}

function Key({ cls, label, value }: { cls: string; label: string; value: string }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={`h-3.5 w-1.5 rounded-full ${cls}`} />
      <span className="text-body">{label}</span> <span className="num font-medium text-ink">{value}</span>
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
