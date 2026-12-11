import Link from "next/link";
import data from "@/data/backtest.json";
import type { Backtest } from "@/lib/types";
import { eur, int, kg, pct } from "@/lib/format";

const bt = data as unknown as Backtest;

export default function Home() {
  const h = bt.headline;
  const habit = bt.policies.habit;
  const proof = bt.policies.proof_replan;

  return (
    <div className="mx-auto max-w-6xl px-6">
      <section className="grid gap-12 py-16 md:grid-cols-[1.2fr_1fr] md:py-24">
        <div>
          <p className="num text-xs uppercase tracking-[0.18em] text-crust">For bakeries · Rethinking Waste</p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] tracking-tight md:text-6xl">
            Bake to demand,
            <br />
            not to habit.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-ink-2">
            Every evening, small bakeries throw out unsold bread they baked out of habit. Proof tells the baker how
            much of each item to bake and when to bake more. It weighs the cost of a wasted croissant against a lost
            sale.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/today" className="rounded-md bg-ink px-5 py-3 text-paper hover:bg-crust transition-colors">
              Replay a real day
            </Link>
            <Link
              href="/impact"
              className="rounded-md border border-ink/20 px-5 py-3 hover:border-ink hover:bg-card transition-colors"
            >
              See the evidence
            </Link>
          </div>
        </div>

        <aside className="self-end rounded-xl border border-line bg-card p-6" aria-label="Replay results">
          <p className="text-sm text-ink-2">
            Replayed on {bt.open_days} days of real sales the model never saw ({bt.test_period[0]} to{" "}
            {bt.test_period[1]}), {bt.products.length} products.
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
            <div>
              <dt className="text-sm text-ink-2">Less waste</dt>
              <dd className="num text-4xl font-semibold text-sage">{pct(h.waste_cut_pct)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-2">Food saved / week</dt>
              <dd className="num text-4xl font-semibold">{kg(h.waste_kg_per_week)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-2">Extra profit / week</dt>
              <dd className="num text-4xl font-semibold">{eur(h.profit_gain_eur_per_week)}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-2">Demand met</dt>
              <dd className="num text-4xl font-semibold">
                {pct(h.fill_rate_proof, 1)}
                <span className="ml-1 text-base font-normal text-ink-2">vs {pct(h.fill_rate_habit, 1)}</span>
              </dd>
            </div>
          </dl>
          <p className="mt-5 border-t border-line pt-4 text-xs text-ink-2">
            Compared with the baker&apos;s habit: same weekday over the last 4 weeks, plus 15%. Fewer items binned{" "}
            <em>and</em> fewer customers turned away.
          </p>
        </aside>
      </section>

      <section className="border-t border-line py-16" aria-labelledby="how">
        <h2 id="how" className="font-serif text-3xl tracking-tight">
          How Proof decides
        </h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3">
          <Step n="01" title="Forecast a range, not a number">
            One model trained on {bt.products.length} products predicts the full range of tomorrow&apos;s demand for
            each item. Days a product sold out are corrected first, because the sales records stop counting when the
            shelf is empty.
          </Step>
          <Step n="02" title="Pick the amount that pays">
            A croissant costs about €0.42 to bake and sells for €1.20. Proof weighs a leftover (cost plus a waste
            penalty) against a missed sale (lost margin) and picks the point in the range where the two balance. This
            is the newsvendor model from operations research.
          </Step>
          <Step n="03" title="Bake in waves">
            It bakes enough for the morning at opening, then checks again at 11:00 and 14:00. If the day is running
            hot it tops up. If it&apos;s quiet it stops. Only the last wave can really end up in the bin.
          </Step>
        </ol>
      </section>

      <section className="border-t border-line py-16" aria-labelledby="ledger">
        <h2 id="ledger" className="font-serif text-3xl tracking-tight">
          Six months, side by side
        </h2>
        <div className="mt-8 overflow-x-auto rounded-xl border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-ink-2">
              <tr>
                <th className="px-5 py-3 font-medium">Over {bt.open_days} days</th>
                <th className="px-5 py-3 font-medium text-right">Baked</th>
                <th className="px-5 py-3 font-medium text-right">Binned</th>
                <th className="px-5 py-3 font-medium text-right">Customers turned away</th>
                <th className="px-5 py-3 font-medium text-right">Profit</th>
              </tr>
            </thead>
            <tbody className="num">
              <tr className="border-b border-line">
                <td className="px-5 py-3 font-sans">Baker&apos;s habit</td>
                <td className="px-5 py-3 text-right">{int(habit.baked_units)}</td>
                <td className="px-5 py-3 text-right text-waste">
                  {int(habit.waste_units)} <span className="text-ink-2">({kg(habit.waste_kg)})</span>
                </td>
                <td className="px-5 py-3 text-right">{int(habit.lost_sales_units)}</td>
                <td className="px-5 py-3 text-right">{eur(habit.profit_eur)}</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-sans font-semibold">Proof</td>
                <td className="px-5 py-3 text-right">{int(proof.baked_units)}</td>
                <td className="px-5 py-3 text-right text-sage font-semibold">
                  {int(proof.waste_units)} <span className="text-ink-2 font-normal">({kg(proof.waste_kg)})</span>
                </td>
                <td className="px-5 py-3 text-right font-semibold">{int(proof.lost_sales_units)}</td>
                <td className="px-5 py-3 text-right font-semibold">{eur(proof.profit_eur)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-ink-2">
          About {kg(h.co2_kg_per_week)} CO₂e a week avoided for a single shop.{" "}
          <Link href="/method" className="underline underline-offset-4 hover:text-ink">
            How we measured this, and what we assumed
          </Link>
          .
        </p>
      </section>
    </div>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <li>
      <span className="num text-sm text-crust">{n}</span>
      <h3 className="mt-2 font-serif text-xl">{title}</h3>
      <p className="mt-3 text-ink-2 leading-relaxed">{children}</p>
    </li>
  );
}
