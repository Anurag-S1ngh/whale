"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ApiUnreachable, getDay, getDays } from "@/lib/api";
import type { DayInfo, DayItem, DayPlan } from "@/lib/types";
import { hourLabel, int, productName } from "@/lib/format";
import { ApiDown } from "@/components/ApiDown";
import { RollingNumber } from "@/components/motion/RollingNumber";
import { PlayIcon } from "@/components/Nav";
import { PageHero } from "@/components/PageHero";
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
    <>
      <PageHero
        eyebrow="Replay of a real day"
        cast={[0, 3]}
        title={plan ? `${plan.weekday}, ${formatDate(plan.date)}` : "Loading…"}
        actions={
          <div className="flex items-center gap-2">
            <button onClick={() => go(-1)} disabled={dayIndex <= 0} className="pill pill-secondary w-11 px-0" aria-label="Previous day">
              <span aria-hidden="true">←</span>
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
              className="num min-h-11 rounded-full bg-cream px-4 text-[15px] font-medium text-ink sm:min-h-10"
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
              className="pill pill-secondary w-11 px-0"
              aria-label="Next day"
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        }
      >
        <p>
          This is the plan Whale would have given the baker, replayed against what customers actually wanted that
          day. Press play to watch it re-plan at{" "}
          {plan?.checks.slice(1).map(hourLabel).join(" and ") ?? "11:00 and 14:00"}.
        </p>
      </PageHero>

      <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
        {/* Clock */}
        <div className="card p-5 md:p-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <button
              onClick={() => {
                if (clock >= closed) setHour(7);
                setPlaying((p) => !p);
              }}
              className="pill pill-primary min-w-28"
            >
              {!playing && <PlayIcon />}
              {playing ? "Pause" : clock >= closed ? "Replay" : "Play day"}
            </button>
            <div className="figure w-32 text-[44px] text-ink" aria-live="polite">
              {isClosed ? "Closed" : hourLabel(clock)}
            </div>
            <div className="min-w-0 flex-1 basis-64">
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
                className="h-11 w-full"
              />
              <div className="num flex justify-between gap-2 text-[13px] text-body">
                <span>07:00 open</span>
                {plan?.checks.slice(1).map((c) => (
                  <span key={c} className={clock >= c ? "font-medium text-ink" : ""}>
                    {hourLabel(c)} check
                  </span>
                ))}
                <span>{plan ? `${hourLabel(closed)} close` : ""}</span>
              </div>
            </div>
          </div>
          {plan?.checks.includes(clock) && !isClosed && (
            <p className="pop mt-4 inline-block rounded-[18px] rounded-bl-md bg-white px-4 py-2.5 text-ink shadow-soft">
              {clock === 7
                ? "Opening bake: enough for the morning, not the whole day."
                : `${hourLabel(clock)} check: Whale compares sales so far with the forecast and bakes more only where the day is running hot.`}
            </p>
          )}
        </div>

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.35fr_1fr]">
          {/* Bake sheet */}
          <section aria-labelledby="sheet" className={`card min-w-0 p-3 transition-opacity md:p-4 ${loading ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-3 pt-2 pb-4">
              <h2 id="sheet" className="heading text-[22px]">
                Bake sheet
              </h2>
              <span className="text-sm text-body">Select a product to see why</span>
            </div>
            <div className="ui max-h-[600px] overflow-auto lg:max-h-[1000px]">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="sticky top-0 z-10 bg-white text-[13px] whitespace-nowrap text-body">
                  <tr className="border-b border-line">
                    <th className="sticky left-0 bg-white px-5 py-3 text-left font-medium">Product</th>
                    {plan?.checks.map((c) => (
                      <th key={c} className="num px-2 py-3 text-right font-medium">
                        {hourLabel(c)}
                      </th>
                    ))}
                    <th className="px-2 py-3 text-right font-medium">Sold</th>
                    <th className="px-2 py-3 text-right font-medium">On shelf</th>
                    <th className="px-5 py-3 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {live?.map(({ it, s }) => {
                    const active = item?.article === it.article;
                    const rowBg = active ? "bg-yellow-soft" : "bg-white";
                    return (
                      <tr
                        key={it.article}
                        onClick={() => setSelected(it.article)}
                        className={`cursor-pointer border-t border-line ${rowBg} ${active ? "" : "hover:bg-cream-2"}`}
                      >
                        <td className={`sticky left-0 px-5 py-2.5 ${rowBg}`}>
                          <button
                            className="min-h-8 text-left font-medium text-ink"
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
                            <td key={c} className="num px-2 py-2.5 text-right">
                              {!shown ? (
                                <span className="text-faint" aria-label="not yet">
                                  ·
                                </span>
                              ) : v > 0 ? (
                                <span className={c === clock ? "inline-block rounded-full bg-blue-soft px-2 font-medium text-blue-ink" : "text-ink"}>
                                  {c === 7 ? int(v) : `+${int(v)}`}
                                </span>
                              ) : (
                                <span className="text-body">0</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="num px-2 py-2.5 text-right text-ink">{int(s.sold)}</td>
                        <td className="num px-2 py-2.5 text-right text-ink">
                          {isClosed ? int(it.proof.waste) : int(s.shelf)}
                        </td>
                        <td className="px-5 py-2.5">
                          <Status s={s} closed={isClosed} it={it} justChecked={plan!.checks.includes(clock)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div className="min-w-0 space-y-4">
            {item && plan && <WhyPanel item={item} plan={plan} clock={clock} closed={isClosed} />}

            <section className="card p-6" aria-labelledby="settings">
              <h2 id="settings" className="heading text-[22px]">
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
                hint="0% means pure profit. Raise it to count disposal and the planet, and Whale bakes leaner."
              />
            </section>
          </div>
        </div>

        {/* End of day */}
        {plan && (
          <section
            aria-labelledby="eod"
            className={`card mt-4 p-6 md:p-8 ${isClosed ? "pop" : ""}`}
          >
            <h2 id="eod" className="heading text-[22px]">
              {isClosed ? "End of day" : "At closing"}
              {!isClosed && <span className="ml-2 font-sans text-[13px] text-body">play the day to reveal</span>}
            </h2>
            {isClosed ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <Compare
                  label="Binned"
                  habit={`${int(plan.totals.habit.waste_units)} items · ${Math.round(plan.totals.habit.waste_kg)} kg`}
                  proof={plan.totals.proof.waste_units}
                  proofSuffix={`items · ${Math.round(plan.totals.proof.waste_kg)} kg`}
                  better={plan.totals.proof.waste_kg <= plan.totals.habit.waste_kg}
                />
                <Compare
                  label="Customers turned away"
                  habit={int(plan.totals.habit.lost_units)}
                  proof={plan.totals.proof.lost_units}
                  better={plan.totals.proof.lost_units <= plan.totals.habit.lost_units}
                />
                <Compare label="Baked" habit={int(plan.totals.habit.baked)} proof={plan.totals.proof.baked} better neutral />
              </div>
            ) : (
              <p className="mt-2 text-body">
                Waste and missed sales are only known once the shop shuts. The baker&apos;s habit for this day would
                have baked {int(plan.totals.habit.baked)} items at opening.
              </p>
            )}
          </section>
        )}
      </div>
    </>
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
    if (it.proof.lost >= 1) return <Badge tone="danger">Ran out · {int(it.proof.lost)} missed</Badge>;
    return it.proof.waste >= 1 ? (
      <Badge tone="muted">{int(it.proof.waste)} left over</Badge>
    ) : (
      <Badge tone="good">Sold through</Badge>
    );
  }
  if (justChecked && s.bakeNow > 0 && s.baked > s.bakeNow) return <Badge tone="action">Bake {int(s.bakeNow)} more</Badge>;
  if (s.shelf < 1 && s.sold > 0) return <Badge tone="danger">Sold out</Badge>;
  return <Badge tone="good">Covered</Badge>;
}

function Badge({ tone, children }: { tone: "good" | "action" | "danger" | "muted"; children: React.ReactNode }) {
  const cls = {
    good: "bg-green-soft text-green-ink",
    action: "bg-black text-white",
    danger: "bg-red-soft text-red-ink",
    muted: "bg-cream text-body",
  }[tone];
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-medium ${cls}`}>{children}</span>
  );
}

function Compare({
  label,
  habit,
  proof,
  proofSuffix = "",
  better,
  neutral,
}: {
  label: string;
  habit: string;
  proof: number;
  proofSuffix?: string;
  better: boolean;
  neutral?: boolean;
}) {
  return (
    <div className="ui p-5">
      <p className="font-medium text-ink">{label}</p>
      <p className="num mt-1 text-[13px] text-body">Habit {habit}</p>
      <p className="mt-4 text-[13px] text-body">Whale</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
        <span
          className={`inline-flex rounded-full px-3 py-1 ${neutral ? "bg-cream" : better ? "bg-green-soft" : "bg-red-soft"}`}
        >
          <RollingNumber text={int(proof)} className="figure text-[36px] text-ink" />
        </span>
        {proofSuffix && <span className="text-[13px] text-body">{proofSuffix}</span>}
      </p>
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
    <div className="mt-5">
      <div className="flex justify-between gap-3">
        <label htmlFor={props.id} className="font-medium text-ink">
          {props.label}
        </label>
        <span className="figure rounded-full bg-white px-3 py-1 text-base text-ink">{props.display}</span>
      </div>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="mt-1 h-11 w-full"
      />
      {props.hint && <p className="text-[13px] text-body">{props.hint}</p>}
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
