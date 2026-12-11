import Link from "next/link";
import data from "@/data/backtest.json";
import type { Backtest } from "@/lib/types";
import { eur, int, kg, pct } from "@/lib/format";
import { LeftCluster, MobileCluster, RightCluster } from "@/components/illustrations/Clusters";
import { MouseParallax } from "@/components/motion/MouseParallax";
import { RollingNumber } from "@/components/motion/RollingNumber";
import { SavingsPanel } from "@/components/home/SavingsPanel";
import { PlayIcon } from "@/components/Nav";

const bt = data as unknown as Backtest;

export default function Home() {
  const h = bt.headline;
  const habit = bt.policies.habit;
  const whale = bt.policies.whale_replan;
  const savedKg = habit.waste_kg - whale.waste_kg;

  return (
    <>
      {/* Hero: narrow centred column, dense clusters of characters bleeding off both edges. */}
      <section className="relative overflow-hidden">
        <MouseParallax className="grid w-full items-center lg:min-h-[720px] lg:grid-cols-[1fr_minmax(0,540px)_1fr]">
          <LeftCluster className="-ml-[12%] hidden h-[620px] w-[112%] lg:block [--cluster-scale:0.8] xl:[--cluster-scale:1.15] min-[87.5rem]:[--cluster-scale:1.35]" />
          <div className="px-5 pt-6 pb-14 text-center lg:px-2 lg:py-20">
            <MobileCluster className="mx-auto mb-8 h-[180px] w-full max-w-[360px] [--cluster-scale:1.2] lg:hidden" />
            <h1 className="heading pop text-[clamp(2.6rem,6.4vw,4.25rem)]">
              Bake to demand,
              <br />
              not to habit.
            </h1>
            <p className="pop mx-auto mt-5 max-w-[420px] text-[15px] text-body" style={{ animationDelay: "80ms" }}>
              Every evening, small bakeries throw out unsold bread they baked out of habit. Whale tells the baker how
              much of each item to bake and when to bake more. It weighs the cost of a wasted croissant against a lost
              sale.
            </p>
            <div className="pop mt-7 flex flex-wrap justify-center gap-2" style={{ animationDelay: "160ms" }}>
              <Link href="/today" className="pill pill-primary">
                <PlayIcon />
                Replay a real day
              </Link>
              <Link href="/impact" className="pill pill-secondary">
                See the evidence
              </Link>
            </div>
          </div>
          <RightCluster className="hidden h-[620px] w-[112%] lg:block [--cluster-scale:0.8] xl:[--cluster-scale:1.15] min-[87.5rem]:[--cluster-scale:1.35]" />
        </MouseParallax>
      </section>

      {/* Results */}
      <section className="mx-auto max-w-6xl px-5 md:px-8" aria-label="Replay results">
        <p className="mx-auto max-w-[520px] text-center text-body">
          Replayed on {bt.open_days} days of real sales the model never saw ({bt.test_period[0]} to{" "}
          {bt.test_period[1]}), {bt.products.length} products.
        </p>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="Less waste" value={pct(h.waste_cut_pct)} tone="bg-green-soft" delay={0} />
          <Stat label="Food saved / week" value={kg(h.waste_kg_per_week)} tone="bg-yellow-soft" delay={80} />
          <Stat label="Extra profit / week" value={eur(h.profit_gain_eur_per_week)} tone="bg-blue-soft" delay={160} />
          <Stat
            label="Demand met"
            value={pct(h.fill_rate_whale, 1)}
            sub={`vs ${pct(h.fill_rate_habit, 1)}`}
            tone="bg-red-soft"
            delay={240}
          />
        </ul>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_minmax(0,380px)] md:items-center">
          <p className="card px-6 py-5 text-center md:text-left">
            Compared with the baker&apos;s habit: same weekday over the last 4 weeks, plus 15%. Fewer items binned{" "}
            <em>and</em> fewer customers turned away.
          </p>
          <SavingsPanel
            days={bt.open_days}
            perWeek={{
              kg: kg(h.waste_kg_per_week),
              items: int(h.waste_units_per_week),
              co2: kg(h.co2_kg_per_week),
              eur: eur(h.profit_gain_eur_per_week),
            }}
            total={{
              kg: kg(savedKg),
              items: int(habit.waste_units - whale.waste_units),
              co2: kg(savedKg * bt.assumptions.co2_kg_per_kg),
              eur: eur(whale.profit_eur - habit.profit_eur),
            }}
          />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-24 md:px-8 md:pt-32" aria-labelledby="how">
        <h2 id="how" className="heading text-center text-[clamp(2rem,4.2vw,2.75rem)]">
          How Whale decides
        </h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          <Step n="1" title="Forecast a range, not a number" ui={<RangeFragment />}>
            One model trained on {bt.products.length} products predicts the full range of tomorrow&apos;s demand for
            each item. Days a product sold out are corrected first, because the sales records stop counting when the
            shelf is empty.
          </Step>
          <Step n="2" title="Pick the amount that pays" ui={<TradeOffFragment />}>
            A croissant costs about €0.42 to bake and sells for €1.20. Whale weighs a leftover (cost plus a waste
            penalty) against a missed sale (lost margin) and picks the point in the range where the two balance. This
            is the newsvendor model from operations research.
          </Step>
          <Step n="3" title="Bake in waves" ui={<WavesFragment />}>
            It bakes enough for the morning at opening, then checks again at 11:00 and 14:00. If the day is running
            hot it tops up. If it&apos;s quiet it stops. Only the last wave can really end up in the bin.
          </Step>
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-24 md:px-8 md:pt-32" aria-labelledby="ledger">
        <h2 id="ledger" className="heading text-center text-[clamp(2rem,4.2vw,2.75rem)]">
          Six months, side by side
        </h2>
        <div className="card mt-10 p-3 md:p-4">
          <div className="ui overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead className="text-[13px] text-body">
                <tr>
                  <th className="px-5 pt-5 pb-3 font-medium">Over {bt.open_days} days</th>
                  <th className="px-5 pt-5 pb-3 text-right font-medium">Baked</th>
                  <th className="px-5 pt-5 pb-3 text-right font-medium">Binned</th>
                  <th className="px-5 pt-5 pb-3 text-right font-medium">Customers turned away</th>
                  <th className="px-5 pt-5 pb-3 text-right font-medium">Profit</th>
                </tr>
              </thead>
              <tbody className="num">
                <tr className="border-t border-line">
                  <td className="px-5 py-4 font-medium text-ink">Baker&apos;s habit</td>
                  <td className="px-5 py-4 text-right">{int(habit.baked_units)}</td>
                  <td className="px-5 py-4 text-right text-red-ink">
                    {int(habit.waste_units)} <span className="text-body">({kg(habit.waste_kg)})</span>
                  </td>
                  <td className="px-5 py-4 text-right">{int(habit.lost_sales_units)}</td>
                  <td className="px-5 py-4 text-right">{eur(habit.profit_eur)}</td>
                </tr>
                <tr className="border-t border-line bg-green-soft/60">
                  <td className="px-5 py-4 font-medium text-ink">Whale</td>
                  <td className="figure px-5 py-4 text-right text-lg text-ink">{int(whale.baked_units)}</td>
                  <td className="figure px-5 py-4 text-right text-lg text-green-ink">
                    {int(whale.waste_units)} <span className="font-sans text-sm text-body">({kg(whale.waste_kg)})</span>
                  </td>
                  <td className="figure px-5 py-4 text-right text-lg text-ink">{int(whale.lost_sales_units)}</td>
                  <td className="figure px-5 py-4 text-right text-lg text-ink">{eur(whale.profit_eur)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <p className="mt-5 text-center text-body">
          About {kg(h.co2_kg_per_week)} CO₂e a week avoided for a single shop.{" "}
          <Link href="/method" className="link">
            How we measured this, and what we assumed
          </Link>
          .
        </p>
      </section>
    </>
  );
}

function Stat({ label, value, sub, tone, delay }: { label: string; value: string; sub?: string; tone: string; delay: number }) {
  return (
    <li className="pop" style={{ animationDelay: `${delay}ms` }}>
      <div className="card h-full px-3 py-5 text-center sm:p-6">
        <p className="text-body">{label}</p>
        <div className={`mx-auto mt-3 inline-flex rounded-full px-3 py-2 sm:px-4 ${tone}`}>
          <RollingNumber text={value} className="figure text-[28px] text-ink sm:text-[40px]" />
        </div>
        {sub && <p className="mt-2 text-[13px] text-body">{sub}</p>}
      </div>
    </li>
  );
}

function Step({ n, title, ui, children }: { n: string; title: string; ui: React.ReactNode; children: React.ReactNode }) {
  return (
    <li>
      <div className="card flex h-full flex-col overflow-hidden">
        {/* A cropped piece of the real interface, bleeding off the top of the card. */}
        <div className="relative h-48 overflow-hidden px-6" aria-hidden="true">
          <div className="absolute inset-x-6 -top-3">{ui}</div>
        </div>
        <div className="px-6 pt-2 pb-7 text-center">
          <span className="figure inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm text-ink">
            {n}
          </span>
          <h3 className="heading mt-3 text-[22px]">{title}</h3>
          <p className="mt-2 text-body">{children}</p>
        </div>
      </div>
    </li>
  );
}

function RangeFragment() {
  return (
    <div className="ui p-5 pt-8">
      <div className="flex items-center justify-between">
        <span className="font-medium">Croissant</span>
        <span className="rounded-full bg-cream px-3 py-1 text-[13px]">€1.20</span>
      </div>
      <div className="relative mt-5 h-8">
        <div className="absolute top-2.5 right-2 left-2 h-3 rounded-full bg-cream" />
        <div className="absolute top-2.5 right-[22%] left-[18%] h-3 rounded-full bg-yellow" />
        <div className="absolute top-0 left-[46%] h-8 w-1.5 rounded-full bg-ink" />
        <div className="absolute top-0 left-[44%] h-8 w-1.5 rounded-full bg-blue" />
      </div>
      <div className="mt-3 flex justify-between text-[13px] text-body">
        <span>17</span>
        <span className="font-medium text-ink">likely 30</span>
        <span>46</span>
      </div>
    </div>
  );
}

function TradeOffFragment() {
  return (
    <div className="ui p-5 pt-8">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-red-soft p-3">
          <p className="text-[13px] text-body">A leftover</p>
          <p className="figure mt-1 text-2xl">€1.02</p>
        </div>
        <div className="rounded-2xl bg-green-soft p-3">
          <p className="text-[13px] text-body">A missed sale</p>
          <p className="figure mt-1 text-2xl">€0.78</p>
        </div>
      </div>
      <div className="mt-3 flex min-h-11 items-center justify-center rounded-full bg-black text-[15px] font-medium text-white">
        Bake to the 43rd percentile
      </div>
    </div>
  );
}

function WavesFragment() {
  return (
    <div className="ui p-5 pt-8">
      <p className="text-[13px] text-body">Croissant · Wed 22 June 2022</p>
      <ul className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          ["07:00", "29", "bg-yellow-soft"],
          ["11:00", "+4", "bg-blue-soft"],
          ["14:00", "+3", "bg-green-soft"],
        ].map(([t, v, c]) => (
          <li key={t} className={`rounded-2xl px-1 py-3 ${c}`}>
            <span className="block text-[13px] text-body">{t}</span>
            <span className="figure mt-1 block text-2xl">{v}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
