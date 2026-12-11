import type { Metadata } from "next";
import Link from "next/link";
import data from "@/data/backtest.json";
import type { Backtest, PolicyKey } from "@/lib/types";
import { eur, int, kg, pct, productName } from "@/lib/format";
import { CountUp } from "@/components/CountUp";
import { PageHero } from "@/components/PageHero";
import { CalibrationChart, FrontierChart, WeeklyChart } from "./Charts";

export const metadata: Metadata = { title: "Impact · Proof" };

const bt = data as unknown as Backtest;

const POLICIES: { key: PolicyKey; name: string; what: string }[] = [
  { key: "habit", name: "Baker's habit", what: "Same weekday over the last 4 weeks, +15%, all baked at opening" },
  { key: "plain", name: "Plain forecast", what: "Same model's single best guess, all baked at opening" },
  {
    key: "proof_no_censoring",
    name: "Proof without sell-out fix",
    what: "Cost-based amount, model trained on raw sales",
  },
  { key: "proof", name: "Proof, one bake", what: "Cost-based amount, all baked at opening" },
  { key: "proof_replan", name: "Proof", what: "Cost-based amount, baked in waves (07:00, 11:00, 14:00)" },
];

export default function ImpactPage() {
  const h = bt.headline;
  const habit = bt.policies.habit;
  const sens = bt.sensitivity;
  const costs = [...new Set(sens.map((s) => s.cost_ratio))];
  const buffers = [...new Set(sens.map((s) => s.habit_buffer))];
  const allWin = sens.every(
    (s) =>
      s.proof_waste_kg < s.habit_waste_kg &&
      s.proof_fill_rate > s.habit_fill_rate &&
      s.proof_profit_eur > s.habit_profit_eur,
  );

  return (
    <>
      <PageHero eyebrow="The evidence" title="Six months of real sales, replayed">
        <p>
          The model was trained on Jan 2021 to Mar 2022 and never saw the {bt.open_days} days below ({bt.test_period[0]}{" "}
          to {bt.test_period[1]}, {bt.products.length} products). Each policy decides how much to bake. Then real demand
          plays out hour by hour against it.
        </p>
      </PageHero>

      <div className="mx-auto max-w-7xl px-5 pb-24 md:px-8">
        <dl className="-mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat tone="forest" delay={0} label="Waste cut vs habit" value={h.waste_cut_pct} format="pct" />
          <Stat
            tone="charcoal"
            delay={100}
            label="Food saved per week"
            value={h.waste_kg_per_week}
            format="kg"
            sub={`${int(h.waste_units_per_week)} items`}
          />
          <Stat
            tone="aqua"
            delay={200}
            label="CO₂e avoided per week"
            value={h.co2_kg_per_week}
            format="kg"
            sub="at 1.3 kg CO₂e per kg bread"
          />
          <Stat
            tone="charcoal"
            delay={300}
            label="Extra profit per week"
            value={h.profit_gain_eur_per_week}
            format="eur"
            sub={`demand met ${pct(h.fill_rate_habit)} → ${pct(h.fill_rate_proof)}`}
          />
        </dl>

        <Section id="policies" title="Every policy, same days">
          <div className="sheet overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-sm text-body">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Policy</th>
                  <th className="px-3 py-3 text-right font-semibold">Waste</th>
                  <th className="px-3 py-3 text-right font-semibold">Demand met</th>
                  <th className="px-3 py-3 text-right font-semibold">Product-days with a miss</th>
                  <th className="px-3 py-3 text-right font-semibold">Profit</th>
                </tr>
              </thead>
              <tbody>
                {POLICIES.map(({ key, name, what }) => {
                  const m = bt.policies[key];
                  const best = key === "proof_replan";
                  return (
                    <tr key={key} className={`border-t border-line ${best ? "bg-[#dcf2c8]" : ""}`}>
                      <td className="px-4 py-3">
                        <div className={best ? "font-semibold" : ""}>{name}</div>
                        <div className="text-xs text-body">{what}</div>
                      </td>
                      <td className="num px-3 py-3 text-right">{kg(m.waste_kg)}</td>
                      <td className="num px-3 py-3 text-right">{pct(m.fill_rate, 1)}</td>
                      <td className="num px-3 py-3 text-right">{pct(m.stockout_rate)}</td>
                      <td className="num px-3 py-3 text-right">{eur(m.profit_eur)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-3xl leading-relaxed text-body">
            Baking less always cuts waste, so waste alone proves nothing. The plain forecast wastes little because it
            runs out on {pct(bt.policies.plain.stockout_rate)} of product-days. Proof is the only policy that cuts waste{" "}
            <em>and</em> turns fewer customers away than the habit: {int(bt.policies.proof_replan.lost_sales_units)}{" "}
            missed sales instead of {int(habit.lost_sales_units)} (
            {pct(1 - bt.policies.proof_replan.lost_sales_units / habit.lost_sales_units)} fewer).
          </p>
          <p className="mt-3 max-w-3xl leading-relaxed text-body">
            One honest trade-off: Proof runs out on slightly more product-days (
            {pct(bt.policies.proof_replan.stockout_rate)} vs {pct(habit.stockout_rate)}). It bakes lean, so it often
            sells the last croissant late in the day. The habit runs out less often, but when it misses, it misses big:
            it was set from last month, not from today.
          </p>
        </Section>

        <Section id="frontier" title="Less waste at every level of service">
          <p className="mb-6 max-w-3xl text-lg leading-relaxed text-body">
            Each curve turns one knob: the habit&apos;s buffer, or how cautious Proof is. Lower and further right is
            better. At the habit&apos;s level of service, the one-bake version already needs about{" "}
            {kg(bt.frontier.proof.length ? interpWaste(bt, habit.fill_rate) : 0)} of waste instead of{" "}
            {kg(habit.waste_kg)}. Baking in waves moves the whole curve: even its leanest setting meets more demand than
            the habit does.
          </p>
          <div className="sheet p-4 md:p-6">
            <FrontierChart bt={bt} />
          </div>
        </Section>

        <Section id="weekly" title="Week by week">
          <p className="mb-6 max-w-3xl text-lg leading-relaxed text-body">
            Watch late August. The town&apos;s summer rush ends, but a baker going by the last four weeks keeps baking
            for crowds that have left. Proof reads the change within days, and its waste stays flat all season.
          </p>
          <div className="sheet p-4 md:p-6">
            <WeeklyChart bt={bt} />
          </div>
        </Section>

        <Section id="sensitivity" title="What if our assumptions are wrong?">
          <p className="mb-6 max-w-3xl text-lg leading-relaxed text-body">
            Two numbers aren&apos;t in the data: what an item costs to bake, and how big a buffer the baker really uses.
            We varied both. {allWin ? "Proof wins on waste, demand met and profit in every cell." : "Results below."}
          </p>
          <div className="sheet overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-sm text-body">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Cost to bake ↓ · Habit buffer →</th>
                  {buffers.map((b) => (
                    <th key={b} className="num px-3 py-3 text-right font-semibold">
                      +{Math.round(b * 100)}%
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {costs.map((c) => (
                  <tr key={c} className="border-t border-line">
                    <td className="num px-4 py-3">{Math.round(c * 100)}% of price</td>
                    {buffers.map((b) => {
                      const s = sens.find((x) => x.cost_ratio === c && x.habit_buffer === b)!;
                      const cut = 1 - s.proof_waste_kg / s.habit_waste_kg;
                      return (
                        <td key={b} className="num px-3 py-3 text-right">
                          <div className="text-forest font-semibold">−{pct(cut)} waste</div>
                          <div className="text-xs text-body">
                            +{((s.proof_fill_rate - s.habit_fill_rate) * 100).toFixed(1)} pts met ·{" "}
                            {eur((s.proof_profit_eur - s.habit_profit_eur) / bt.weeks)}/wk
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="calibration" title="Can the forecast's ranges be trusted?">
          <p className="mb-6 max-w-3xl text-lg leading-relaxed text-body">
            If the forecast says demand will be below X on 80% of days, it should be. Proof&apos;s ranges sit close to
            the diagonal. A model trained on raw sales sits below it: it learned that demand stops when the shelf is
            empty, and systematically under-bakes. We detected sell-outs on {pct(bt.censoring.stockout_days_share)} of
            product-days in this period.
          </p>
          <div className="sheet p-4 md:p-6">
            <CalibrationChart bt={bt} />
          </div>
        </Section>

        <Section id="products" title="Product by product">
          <div className="sheet overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-sm text-body">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Product</th>
                  <th className="px-3 py-3 text-right font-semibold">Price</th>
                  <th className="px-3 py-3 text-right font-semibold">Binned, habit</th>
                  <th className="px-3 py-3 text-right font-semibold">Binned, Proof</th>
                  <th className="px-3 py-3 text-right font-semibold">Missed, habit</th>
                  <th className="px-3 py-3 text-right font-semibold">Missed, Proof</th>
                </tr>
              </thead>
              <tbody className="num">
                {bt.per_product.map((p) => (
                  <tr key={p.article} className="border-t border-line">
                    <td className="px-4 py-2 font-sans">{productName(p.article)}</td>
                    <td className="px-3 py-2 text-right">{eur(p.price, 2)}</td>
                    <td className="px-3 py-2 text-right">{int(p.habit_waste)}</td>
                    <td
                      className={`px-3 py-2 text-right ${p.proof_waste <= p.habit_waste ? "text-forest" : "text-danger"}`}
                    >
                      {int(p.proof_waste)}
                    </td>
                    <td className="px-3 py-2 text-right">{int(p.habit_lost)}</td>
                    <td
                      className={`px-3 py-2 text-right ${p.proof_lost <= p.habit_lost ? "text-forest" : "text-danger"}`}
                    >
                      {int(p.proof_lost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-5 text-body">
            Assumptions and limits are on the{" "}
            <Link href="/method" className="link text-forest">
              Method
            </Link>{" "}
            page.
          </p>
        </Section>
      </div>
    </>
  );
}

function interpWaste(bt: Backtest, fill: number) {
  const pts = bt.frontier.proof;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (a.fill_rate <= fill && fill <= b.fill_rate) {
      const t = (fill - a.fill_rate) / (b.fill_rate - a.fill_rate);
      return a.waste_kg + t * (b.waste_kg - a.waste_kg);
    }
  }
  return pts[pts.length - 1].waste_kg;
}

const TONES = {
  forest: { card: "on-dark bg-forest", label: "text-white/85", value: "text-bright", sub: "text-white/80" },
  charcoal: { card: "on-dark bg-charcoal", label: "text-white/85", value: "text-bright", sub: "text-white/80" },
  aqua: { card: "bg-aqua", label: "text-ink", value: "text-forest", sub: "text-ink" },
} as const;

function Stat({
  label,
  value,
  format,
  sub,
  tone,
  delay,
}: {
  label: string;
  value: number;
  format: "pct" | "kg" | "eur";
  sub?: string;
  tone: keyof typeof TONES;
  delay: number;
}) {
  const t = TONES[tone];
  return (
    <div className={`rise rounded-[28px] p-7 ${t.card}`} style={{ animationDelay: `${delay}ms` }}>
      <dt className={`font-semibold ${t.label}`}>{label}</dt>
      <dd className={`mt-3 text-[48px] ${t.value}`}>
        <CountUp value={value} format={format} className="figure" />
      </dd>
      {sub && <dd className={`mt-2 text-sm font-semibold ${t.sub}`}>{sub}</dd>}
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-20 md:mt-28">
      <h2 id={id} className="display mb-6 max-w-4xl text-[clamp(2.25rem,5vw,3.75rem)] text-balance text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}
