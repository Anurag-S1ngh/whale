"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ApiUnreachable, getDay, getDays } from "@/lib/api";
import type { DayInfo, DayItem, DayPlan } from "@/lib/types";
import { hourLabel, int, kg, productName } from "@/lib/format";
import { ApiDown } from "@/components/ApiDown";
import { WhyPanel } from "./WhyPanel";

const DEMO_DATE = "2022-06-22";
const DEFAULT_COST = 0.35;
const DEFAULT_PENALTY = 0.5;
const STEP_MS = 900;

/** State of one product at the start of `hour` (bakes for that hour already on the shelf). */
export function shelfAt(item: DayItem, hours: number[], hour: number) {
  const i = Math.min(hours.indexOf(hour) === -1 ? hours.length : hours.indexOf(hour), hours.length);
  const sum = (a: number[], n: number) => a.slice(0, n).reduce((s, x) => s + x, 0);
  const prevStock = i > 0 ? item.proof.stock[i - 1] : 0;
  const bakeNow = i < hours.length ? item.proof.bakes[i] : 0;
  return {
    baked: sum(item.proof.bakes, Math.min(i + 1, hours.length)),
    sold: sum(item.proof.sold, i),
    shelf: prevStock + bakeNow,
    bakeNow,
    demandSoFar: sum(item.hourly_demand, i),
  };
}

export function TodayClient() {
  const [days, setDays] = useState<DayInfo[]>([]);
  const [date, setDate] = useState(DEMO_DATE);
  const [cost, setCost] = useState(DEFAULT_COST);
  const [penalty, setPenalty] = useState(DEFAULT_PENALTY);
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const [hour, setHour] = useState(7);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string>("CROISSANT");

  useEffect(() => {
    const ac = new AbortController();
    getDays(ac.signal)
      .then((d) => setDays(d.days))
      .catch((e) => !ac.signal.aborted && setError(e));
    return () => ac.abort();
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      getDay(date, cost, penalty, ac.signal)
        .then((p) => {
          setPlan(p);
          setError(null);
        })
        .catch((e) => !ac.signal.aborted && setError(e))
        .finally(() => !ac.signal.aborted && setLoading(false));
    }, 200);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [date, cost, penalty]);

  const closed = plan ? plan.close_hour + 1 : 19;
  const clock = plan ? Math.min(hour, closed) : hour;

  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => {
      setHour((h) => {
        if (h >= closed) {
          setPlaying(false);
          return h;
        }
        return h + 1;
      });
    }, STEP_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, closed]);

  const dayIndex = days.findIndex((d) => d.date === date);
  const go = (delta: number) => {
    const next = days[dayIndex + delta];
    if (next) {
      setDate(next.date);
      setHour(7);
      setPlaying(false);
    }
  };

  const isClosed = clock >= closed;
  const item = plan?.items.find((i) => i.article === selected) ?? plan?.items[0];

  const live = useMemo(() => {
    if (!plan) return null;
    return plan.items.map((it) => ({ it, s: shelfAt(it, plan.hours, clock) }));
  }, [plan, clock]);

  if (error instanceof ApiUnreachable) return <ApiDown message={error.message} />;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="num text-xs uppercase tracking-[0.18em] text-crust">Replay of a real day</p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight">
            {plan ? `${plan.weekday}, ${formatDate(plan.date)}` : "Loading…"}
          </h1>
          <p className="mt-2 text-ink-2 max-w-xl">
            This is the plan Proof would have given the baker, replayed against what customers actually wanted that
            day. Press play to watch it re-plan at {plan?.checks.slice(1).map(hourLabel).join(" and ") ?? "11:00 and 14:00"}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => go(-1)} disabled={dayIndex <= 0} className="btn" aria-label="Previous day">
            ←
          </button>
          <label className="sr-only" htmlFor="day">
            Day
          </label>
          <select
            id="day"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setHour(7);
              setPlaying(false);
            }}
            className="num rounded-md border border-line bg-card px-3 py-2 text-sm"
          >
            {days.map((d) => (
              <option key={d.date} value={d.date}>
                {d.date} · {d.weekday.slice(0, 3)}
              </option>
            ))}
          </select>
          <button
            onClick={() => go(1)}
            disabled={dayIndex === -1 || dayIndex >= days.length - 1}
            className="btn"
            aria-label="Next day"
          >
            →
          </button>
        </div>
      </div>

      {/* Clock */}
      <div className="mt-8 rounded-xl border border-line bg-card p-5">
        <div className="flex flex-wrap items-center gap-5">
          <button
            onClick={() => {
              if (clock >= closed) setHour(7);
              setPlaying((p) => !p);
            }}
            className="rounded-md bg-ink px-4 py-2 text-paper hover:bg-crust transition-colors min-w-24"
          >
            {playing ? "Pause" : clock >= closed ? "Replay" : "Play day"}
          </button>
          <div className="num text-3xl font-semibold w-28" aria-live="polite">
            {isClosed ? "Closed" : hourLabel(clock)}
          </div>
          <div className="flex-1 min-w-64">
            <label htmlFor="clock" className="sr-only">
              Time of day
            </label>
            <input
              id="clock"
              type="range"
              min={7}
              max={closed}
              step={1}
              value={clock}
              onChange={(e) => {
                setPlaying(false);
                setHour(Number(e.target.value));
              }}
              className="w-full"
            />
            <div className="num mt-1 flex justify-between text-xs text-ink-2">
              <span>07:00 open</span>
              {plan?.checks.slice(1).map((c) => (
                <span key={c} className={clock >= c ? "text-crust" : ""}>
                  {hourLabel(c)} check
                </span>
              ))}
              <span>{plan ? `${hourLabel(closed)} close` : ""}</span>
            </div>
          </div>
        </div>
        {plan?.checks.includes(clock) && !isClosed && (
          <p className="mt-3 text-sm text-crust">
            {clock === 7
              ? "Opening bake: enough for the morning, not the whole day."
              : `${hourLabel(clock)} check: Proof compares sales so far with the forecast and bakes more only where the day is running hot.`}
          </p>
        )}
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Bake sheet */}
        <section aria-labelledby="sheet" className={`rounded-xl border border-line bg-card ${loading ? "opacity-60" : ""}`}>
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 id="sheet" className="font-serif text-lg">
              Bake sheet
            </h2>
            <span className="text-xs text-ink-2">Select a product to see why</span>
          </div>
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card text-ink-2 text-xs">
                <tr className="border-b border-line">
                  <th className="px-4 py-2 text-left font-medium">Product</th>
                  {plan?.checks.map((c) => (
                    <th key={c} className="px-2 py-2 text-right font-medium num">
                      {hourLabel(c)}
                    </th>
                  ))}
                  <th className="px-2 py-2 text-right font-medium">Sold</th>
                  <th className="px-2 py-2 text-right font-medium">On shelf</th>
                  <th className="px-4 py-2 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {live?.map(({ it, s }) => {
                  const active = item?.article === it.article;
                  return (
                    <tr
                      key={it.article}
                      onClick={() => setSelected(it.article)}
                      className={`cursor-pointer border-b border-line/60 ${active ? "bg-crust-soft/60" : "hover:bg-paper-2/60"}`}
                    >
                      <td className="px-4 py-2">
                        <button
                          className="text-left"
                          onClick={() => setSelected(it.article)}
                          aria-pressed={active}
                        >
                          {productName(it.article)}
                        </button>
                      </td>
                      {plan!.checks.map((c) => {
                        const idx = plan!.hours.indexOf(c);
                        const shown = clock >= c;
                        const v = it.proof.bakes[idx];
                        return (
                          <td key={c} className="num px-2 py-2 text-right">
                            {!shown ? (
                              <span className="text-line">·</span>
                            ) : v > 0 ? (
                              <span className={c === clock ? "font-semibold text-crust" : ""}>
                                {c === 7 ? int(v) : `+${int(v)}`}
                              </span>
                            ) : (
                              <span className="text-ink-2">0</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="num px-2 py-2 text-right">{int(s.sold)}</td>
                      <td className="num px-2 py-2 text-right">{isClosed ? int(it.proof.waste) : int(s.shelf)}</td>
                      <td className="px-4 py-2">
                        <Status s={s} closed={isClosed} it={it} justChecked={plan!.checks.includes(clock)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-6">
          {item && plan && <WhyPanel item={item} plan={plan} clock={clock} closed={isClosed} />}

          <section className="rounded-xl border border-line bg-card p-5" aria-labelledby="settings">
            <h2 id="settings" className="font-serif text-lg">
              Your economics
            </h2>
            <Slider
              id="cost"
              label="Cost to bake, as a share of price"
              value={cost}
              min={0.15}
              max={0.6}
              step={0.05}
              onChange={setCost}
              display={`${Math.round(cost * 100)}%`}
            />
            <Slider
              id="penalty"
              label="Extra penalty on waste, as a share of price"
              value={penalty}
              min={0}
              max={1.5}
              step={0.1}
              onChange={setPenalty}
              display={`${Math.round(penalty * 100)}%`}
              hint="0% means pure profit. Raise it to count disposal and the planet, and Proof bakes leaner."
            />
          </section>
        </div>
      </div>

      {/* End of day */}
      {plan && (
        <section
          aria-labelledby="eod"
          className={`mt-6 rounded-xl border p-6 transition-colors ${isClosed ? "border-sage bg-sage-soft/50" : "border-line bg-card"}`}
        >
          <h2 id="eod" className="font-serif text-lg">
            {isClosed ? "End of day" : "At closing"}
            {!isClosed && <span className="ml-2 text-sm font-sans text-ink-2">play the day to reveal</span>}
          </h2>
          {isClosed ? (
            <div className="mt-4 grid gap-6 sm:grid-cols-3">
              <Compare
                label="Binned"
                habit={`${int(plan.totals.habit.waste_units)} items · ${kg(plan.totals.habit.waste_kg)}`}
                proof={`${int(plan.totals.proof.waste_units)} items · ${kg(plan.totals.proof.waste_kg)}`}
                better={plan.totals.proof.waste_kg <= plan.totals.habit.waste_kg}
              />
              <Compare
                label="Customers turned away"
                habit={int(plan.totals.habit.lost_units)}
                proof={int(plan.totals.proof.lost_units)}
                better={plan.totals.proof.lost_units <= plan.totals.habit.lost_units}
              />
              <Compare
                label="Baked"
                habit={int(plan.totals.habit.baked)}
                proof={int(plan.totals.proof.baked)}
                better
                neutral
              />
            </div>
          ) : (
            <p className="mt-2 text-sm text-ink-2">
              Waste and missed sales are only known once the shop shuts. The baker&apos;s habit for this day would
              have baked {int(plan.totals.habit.baked)} items at opening.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function Status({
  s,
  closed,
  it,
  justChecked,
}: {
  s: ReturnType<typeof shelfAt>;
  closed: boolean;
  it: DayItem;
  justChecked: boolean;
}) {
  if (closed) {
    if (it.proof.lost >= 1)
      return <Badge tone="waste">Ran out · {int(it.proof.lost)} missed</Badge>;
    return it.proof.waste >= 1 ? <Badge tone="muted">{int(it.proof.waste)} left over</Badge> : <Badge tone="sage">Sold through</Badge>;
  }
  if (justChecked && s.bakeNow > 0 && s.baked > s.bakeNow) return <Badge tone="crust">Bake {int(s.bakeNow)} more</Badge>;
  if (s.shelf < 1 && s.sold > 0) return <Badge tone="waste">Sold out</Badge>;
  return <Badge tone="sage">Covered</Badge>;
}

function Badge({ tone, children }: { tone: "sage" | "crust" | "waste" | "muted"; children: React.ReactNode }) {
  const cls = {
    sage: "bg-sage-soft text-sage",
    crust: "bg-crust text-paper",
    waste: "bg-waste/10 text-waste",
    muted: "bg-paper-2 text-ink-2",
  }[tone];
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs ${cls}`}>{children}</span>;
}

function Compare({
  label,
  habit,
  proof,
  better,
  neutral,
}: {
  label: string;
  habit: string;
  proof: string;
  better: boolean;
  neutral?: boolean;
}) {
  return (
    <div>
      <p className="text-sm text-ink-2">{label}</p>
      <p className="num mt-1 text-sm text-ink-2">
        Habit <span className="text-ink">{habit}</span>
      </p>
      <p className={`num text-xl font-semibold ${neutral ? "" : better ? "text-sage" : "text-waste"}`}>Proof {proof}</p>
    </div>
  );
}

function Slider(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
  hint?: string;
}) {
  return (
    <div className="mt-4">
      <div className="flex justify-between text-sm">
        <label htmlFor={props.id}>{props.label}</label>
        <span className="num">{props.display}</span>
      </div>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="mt-2 w-full"
      />
      {props.hint && <p className="mt-1 text-xs text-ink-2">{props.hint}</p>}
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
