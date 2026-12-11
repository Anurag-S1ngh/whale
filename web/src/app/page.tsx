import Link from "next/link";
import data from "@/data/backtest.json";
import type { Backtest } from "@/lib/types";
import { eur, int, kg, pct } from "@/lib/format";
import { CountUp } from "@/components/CountUp";
import { SavingsPanel } from "@/components/home/SavingsPanel";

const bt = data as unknown as Backtest;

export default function Home() {
  const h = bt.headline;
  const habit = bt.policies.habit;
  const proof = bt.policies.proof_replan;
  const co2 = bt.assumptions.co2_kg_per_kg;
  const savedKg = habit.waste_kg - proof.waste_kg;

  return (
    <>
      {/* Hero: full bright-green screen; cards rise from the bottom and are cropped by the fold. */}
      <section className="flex flex-col overflow-hidden bg-bright text-forest">
        <div className="mx-auto w-full max-w-7xl px-5 pt-10 text-center md:px-8 md:pt-12">
          <p className="eyebrow">For bakeries · Rethinking Waste</p>
          <h1 className="display mx-auto mt-5 text-[clamp(3.25rem,9.2vw,6.5rem)]">
            Bake to demand,
            <br />
            not to habit.
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed font-semibold">
            Every evening, small bakeries throw out unsold bread they baked out of habit. Proof tells the baker how
            much of each item to bake and when to bake more. It weighs the cost of a wasted croissant against a lost
            sale.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/today" className="pill pill-primary">
              Replay a real day
            </Link>
            <Link href="/impact" className="pill pill-secondary">
              See the evidence
            </Link>
          </div>
        </div>

        <ul
          className="mx-auto mt-12 grid w-full max-w-7xl gap-4 px-5 pb-10 md:mt-14 md:px-8 lg:grid-cols-3 lg:pb-0"
          aria-label="Replay results"
        >
          <HeroCard tone="forest" delay={0}>
            <p className="text-[22px] font-semibold text-bright">Less waste</p>
            <p className="mt-2 text-white/85">
              Replayed on {bt.open_days} days of real sales the model never saw, {bt.products.length} products.
            </p>
            <p className="mt-5 text-[64px] text-bright">
              <CountUp value={h.waste_cut_pct} format="pct" className="figure" />
            </p>
            <Link href="/impact" className="link mt-3 inline-block text-bright">
              See the evidence
            </Link>
            <div className="panel mt-6 p-5" aria-label="Croissant bake waves on Wednesday 22 June 2022">
              <p className="text-sm font-semibold text-body">Croissant · Wed 22 June 2022</p>
              <ul className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  ["07:00", "30"],
                  ["11:00", "+3"],
                  ["14:00", "+3"],
                ].map(([t, v]) => (
                  <li key={t} className="rounded-2xl bg-surface px-2 py-3">
                    <span className="block text-xs font-semibold text-body">{t}</span>
                    <span className="figure mt-1 block text-2xl text-forest">{v}</span>
                  </li>
                ))}
              </ul>
            </div>
          </HeroCard>

          <HeroCard tone="charcoal" delay={100}>
            <p className="text-[22px] font-semibold text-bright">Food saved</p>
            <p className="mt-2 text-white/85">
              Compared with the baker&apos;s habit, for a single shop. About {kg(h.co2_kg_per_week)} CO₂e a week.
            </p>
            <Link href="/method" className="link mt-3 inline-block text-bright">
              How we measured this
            </Link>
            <div className="mt-6">
              <SavingsPanel
                days={bt.open_days}
                perWeek={{
                  kg: h.waste_kg_per_week,
                  items: h.waste_units_per_week,
                  co2: h.co2_kg_per_week,
                  eur: h.profit_gain_eur_per_week,
                }}
                total={{
                  kg: savedKg,
                  items: habit.waste_units - proof.waste_units,
                  co2: savedKg * co2,
                  eur: proof.profit_eur - habit.profit_eur,
                }}
              />
            </div>
          </HeroCard>

          <HeroCard tone="aqua" delay={200}>
            <p className="text-[22px] font-semibold text-forest">Demand met</p>
            <p className="mt-2 text-ink">
              Compared with the baker&apos;s habit: same weekday over the last 4 weeks, plus 15%. Fewer items binned{" "}
              <em>and</em> fewer customers turned away.
            </p>
            <p className="mt-5 text-[64px] text-forest">
              <CountUp value={h.fill_rate_proof} format="pct" decimals={1} className="figure" />
            </p>
            <p className="mt-1 font-semibold text-forest">vs {pct(h.fill_rate_habit, 1)} with the habit</p>
            <Link href="/today" className="link mt-3 inline-block text-forest">
              Replay a real day
            </Link>
          </HeroCard>
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28" aria-labelledby="how">
        <h2 id="how" className="display text-[clamp(2.5rem,5.5vw,4rem)] text-ink">
          How Proof decides
        </h2>
        <ol className="mt-12 grid gap-4 lg:grid-cols-3">
          <Step n="01" title="Forecast a range, not a number" tone="forest">
            One model trained on {bt.products.length} products predicts the full range of tomorrow&apos;s demand for
            each item. Days a product sold out are corrected first, because the sales records stop counting when the
            shelf is empty.
          </Step>
          <Step n="02" title="Pick the amount that pays" tone="charcoal">
            A croissant costs about €0.42 to bake and sells for €1.20. Proof weighs a leftover (cost plus a waste
            penalty) against a missed sale (lost margin) and picks the point in the range where the two balance. This
            is the newsvendor model from operations research.
          </Step>
          <Step n="03" title="Bake in waves" tone="aqua">
            It bakes enough for the morning at opening, then checks again at 11:00 and 14:00. If the day is running
            hot it tops up. If it&apos;s quiet it stops. Only the last wave can really end up in the bin.
          </Step>
        </ol>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-24 md:px-8 md:pb-32" aria-labelledby="ledger">
        <h2 id="ledger" className="display text-[clamp(2.5rem,5.5vw,4rem)] text-ink">
          Six months, side by side
        </h2>
        <div className="sheet mt-10 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="text-sm text-body">
              <tr>
                <th className="px-6 pt-6 pb-3 font-semibold">Over {bt.open_days} days</th>
                <th className="px-6 pt-6 pb-3 text-right font-semibold">Baked</th>
                <th className="px-6 pt-6 pb-3 text-right font-semibold">Binned</th>
                <th className="px-6 pt-6 pb-3 text-right font-semibold">Customers turned away</th>
                <th className="px-6 pt-6 pb-3 text-right font-semibold">Profit</th>
              </tr>
            </thead>
            <tbody className="num">
              <tr className="border-t border-line">
                <td className="px-6 py-5 font-semibold text-ink">Baker&apos;s habit</td>
                <td className="px-6 py-5 text-right">{int(habit.baked_units)}</td>
                <td className="px-6 py-5 text-right text-danger font-semibold">
                  {int(habit.waste_units)} <span className="font-normal text-body">({kg(habit.waste_kg)})</span>
                </td>
                <td className="px-6 py-5 text-right">{int(habit.lost_sales_units)}</td>
                <td className="px-6 py-5 text-right">{eur(habit.profit_eur)}</td>
              </tr>
              <tr className="border-t border-line bg-bright/40">
                <td className="px-6 py-5 text-lg font-bold text-forest">Proof</td>
                <td className="figure px-6 py-5 text-right text-lg text-forest">{int(proof.baked_units)}</td>
                <td className="figure px-6 py-5 text-right text-lg text-forest">
                  {int(proof.waste_units)}{" "}
                  <span className="font-sans text-base font-semibold">({kg(proof.waste_kg)})</span>
                </td>
                <td className="figure px-6 py-5 text-right text-lg text-forest">{int(proof.lost_sales_units)}</td>
                <td className="figure px-6 py-5 text-right text-lg text-forest">{eur(proof.profit_eur)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-5 text-body">
          About {kg(h.co2_kg_per_week)} CO₂e a week avoided for a single shop.{" "}
          <Link href="/method" className="link text-forest">
            How we measured this, and what we assumed
          </Link>
          .
        </p>
      </section>
    </>
  );
}

const TONES = {
  forest: "on-dark bg-forest text-white",
  charcoal: "on-dark bg-charcoal text-white",
  aqua: "bg-aqua text-ink",
} as const;

function HeroCard({
  tone,
  delay,
  children,
}: {
  tone: keyof typeof TONES;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <li
      className={`rise rounded-3xl p-7 lg:min-h-[520px] lg:rounded-b-none lg:pb-10 ${TONES[tone]}`}
      style={{ animationDelay: `${delay + 150}ms` }}
    >
      {children}
    </li>
  );
}

function Step({
  n,
  title,
  tone,
  children,
}: {
  n: string;
  title: string;
  tone: keyof typeof TONES;
  children: React.ReactNode;
}) {
  const dark = tone !== "aqua";
  return (
    <li className={`rounded-[32px] p-7 ${TONES[tone]}`}>
      <span className={`figure text-5xl ${dark ? "text-bright" : "text-forest"}`}>{n}</span>
      <h3 className={`mt-6 text-[22px] font-semibold ${dark ? "text-bright" : "text-forest"}`}>{title}</h3>
      <p className={`mt-3 leading-relaxed ${dark ? "text-white/85" : "text-ink"}`}>{children}</p>
    </li>
  );
}
