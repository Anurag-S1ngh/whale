import type { Metadata } from "next";
import Link from "next/link";
import data from "@/data/backtest.json";
import type { Backtest, PolicyKey } from "@/lib/types";
import { eur, int, kg, pct, productName } from "@/lib/format";
import { RollingNumber } from "@/components/motion/RollingNumber";
import { PageHero } from "@/components/PageHero";
import { CalibrationChart, FrontierChart, WeeklyChart } from "./Charts";

export const metadata: Metadata = { title: "Impact · Whale" };

const bt = data as unknown as Backtest;

const POLICIES: { key: PolicyKey; name: string; what: string }[] = [
  { key: "habit", name: "Baker's habit", what: "Same weekday over the last 4 weeks, +15%, all baked at opening" },
  { key: "plain", name: "Plain forecast", what: "Same model's single best guess, all baked at opening" },
  {
    key: "whale_no_censoring",
    name: "Whale without sell-out fix",
    what: "Cost-based amount, model trained on raw sales",
  },
  { key: "whale", name: "Whale, one bake", what: "Cost-based amount, all baked at opening" },
  { key: "whale_replan", name: "Whale", what: "Cost-based amount, baked in waves (07:00, 11:00, 14:00)" },
];

export default function ImpactPage() {
  const h = bt.headline;
  const habit = bt.policies.habit;
  const sens = bt.sensitivity;
  const costs = [...new Set(sens.map((s) => s.cost_ratio))];
  const buffers = [...new Set(sens.map((s) => s.habit_buffer))];
  const allWin = sens.every(
    (s) =>
      s.whale_waste_kg < s.habit_waste_kg &&
      s.whale_fill_rate > s.habit_fill_rate &&
      s.whale_profit_eur > s.habit_profit_eur,
  );

  return (
    <>
      <PageHero eyebrow="The evidence" title="Six months of real sales, replayed" cast={[2, 1]}>
        <p>
          The model was trained on Jan 2021 to Mar 2022 and never saw the {bt.open_days} days below ({bt.test_period[0]}{" "}
          to {bt.test_period[1]}, {bt.products.length} products). Each policy decides how much to bake. Then real demand
          plays out hour by hour against it.
        </p>
      </PageHero>

      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Headline results">
          <Stat tone="bg-green-soft" delay={0} label="Waste cut vs habit" value={pct(h.waste_cut_pct)} />
          <Stat
            tone="bg-yellow-soft"
            delay={80}
            label="Food saved per week"
            value={kg(h.waste_kg_per_week)}
            sub={`${int(h.waste_units_per_week)} items`}
          />
          <Stat
            tone="bg-blue-soft"
            delay={160}
            label="CO₂e avoided per week"
            value={kg(h.co2_kg_per_week)}
            sub="at 1.3 kg CO₂e per kg bread"
          />
          <Stat
            tone="bg-red-soft"
            delay={240}
            label="Extra profit per week"
            value={eur(h.profit_gain_eur_per_week)}
            sub={`demand met ${pct(h.fill_rate_habit)} → ${pct(h.fill_rate_whale)}`}
          />
        </ul>

        <Section id="policies" title="Every policy, same days">
          <div className="ui overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-[13px] whitespace-nowrap text-body">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Policy</th>
                  <th className="px-3 py-3 text-right font-medium">Waste</th>
                  <th className="px-3 py-3 text-right font-medium">Demand met</th>
                  <th className="px-3 py-3 text-right font-medium">Product-days with a miss</th>
                  <th className="px-3 py-3 text-right font-medium">Profit</th>
                </tr>
              </thead>
              <tbody>
                {POLICIES.map(({ key, name, what }) => {
                  const m = bt.policies[key];
                  const best = key === "whale_replan";
                  return (
                    <tr key={key} className={`border-t border-line ${best ? "bg-green-soft/70" : ""}`}>
                      <td className="px-4 py-3">
                        <div className={best ? "font-medium" : ""}>{name}</div>
                        <div className="text-[13px] text-body">{what}</div>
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
          <p className="mx-auto mt-6 max-w-[640px] text-center text-body">
            Baking less always cuts waste, so waste alone proves nothing. The plain forecast wastes little because it
            runs out on {pct(bt.policies.plain.stockout_rate)} of product-days. Whale is the only policy that cuts waste{" "}
            <em>and</em> turns fewer customers away than the habit: {int(bt.policies.whale_replan.lost_sales_units)}{" "}
            missed sales instead of {int(habit.lost_sales_units)} (
            {pct(1 - bt.policies.whale_replan.lost_sales_units / habit.lost_sales_units)} fewer).
          </p>
          <p className="mx-auto mt-3 max-w-[640px] text-center text-body">
            One honest trade-off: Whale runs out on slightly more product-days (
            {pct(bt.policies.whale_replan.stockout_rate)} vs {pct(habit.stockout_rate)}). It bakes lean, so it often
            sells the last croissant late in the day. The habit runs out less often, but when it misses, it misses big:
            it was set from last month, not from today.
          </p>
        </Section>

        <Section id="frontier" title="Less waste at every level of service">
          <p className="mx-auto mb-8 max-w-[560px] text-center text-body">
            Each curve turns one knob: the habit&apos;s buffer, or how cautious Whale is. Lower and further right is
            better. At the habit&apos;s level of service, the one-bake version already needs about{" "}
            {kg(bt.frontier.whale.length ? interpWaste(bt, habit.fill_rate) : 0)} of waste instead of{" "}
            {kg(habit.waste_kg)}. Baking in waves moves the whole curve: even its leanest setting meets more demand than
            the habit does.
          </p>
          <div className="card p-3 md:p-4">
            <div className="ui p-3 md:p-5">
              <FrontierChart bt={bt} />
            </div>
          </div>
        </Section>

        <Section id="weekly" title="Week by week">
          <p className="mx-auto mb-8 max-w-[560px] text-center text-body">
            Watch late August. The town&apos;s summer rush ends, but a baker going by the last four weeks keeps baking
            for crowds that have left. Whale reads the change within days, and its waste stays flat all season.
          </p>
          <div className="card p-3 md:p-4">
            <div className="ui p-3 md:p-5">
              <WeeklyChart bt={bt} />
            </div>
          </div>
        </Section>

        <Section id="sensitivity" title="What if our assumptions are wrong?">
          <p className="mx-auto mb-8 max-w-[560px] text-center text-body">
            Two numbers aren&apos;t in the data: what an item costs to bake, and how big a buffer the baker really uses.
            We varied both. {allWin ? "Whale wins on waste, demand met and profit in every cell." : "Results below."}
          </p>
          <div className="ui overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-[13px] whitespace-nowrap text-body">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Cost to bake ↓ · Habit buffer →</th>
                  {buffers.map((b) => (
                    <th key={b} className="num px-3 py-3 text-right font-medium">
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
                      const cut = 1 - s.whale_waste_kg / s.habit_waste_kg;
                      return (
                        <td key={b} className="num px-3 py-3 text-right">
                          <div className="font-medium text-green-ink">−{pct(cut)} waste</div>
                          <div className="text-[13px] text-body">
                            +{((s.whale_fill_rate - s.habit_fill_rate) * 100).toFixed(1)} pts met ·{" "}
                            {eur((s.whale_profit_eur - s.habit_profit_eur) / bt.weeks)}/wk
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mx-auto mt-10 mb-6 max-w-[560px] text-center text-body">
            The waste penalty is our choice, not data. Here it is varied from 0 (pure profit) to 100% of the price.
          </p>
          <div className="ui overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-[13px] whitespace-nowrap text-body">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Waste penalty</th>
                  <th className="px-3 py-3 text-right font-medium">Waste, Whale vs habit</th>
                  <th className="px-3 py-3 text-right font-medium">Demand met</th>
                  <th className="px-3 py-3 text-right font-medium">Profit per week</th>
                </tr>
              </thead>
              <tbody className="num">
                {bt.penalty_sensitivity.map((p) => (
                  <tr key={p.waste_penalty_ratio} className="border-t border-line">
                    <td className="px-4 py-3">
                      {Math.round(p.waste_penalty_ratio * 100)}% of price
                      {p.waste_penalty_ratio === bt.assumptions.waste_penalty_ratio && (
                        <span className="ml-2 rounded-full bg-cream px-2 py-0.5 text-[12px] text-body">default</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span
                        className={
                          p.whale_waste_kg < p.habit_waste_kg
                            ? "font-medium text-green-ink"
                            : "font-medium text-red-ink"
                        }
                      >
                        {signedPct(p.whale_waste_kg / p.habit_waste_kg - 1)}
                      </span>{" "}
                      <span className="text-body">({kg(p.whale_waste_kg)})</span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      {pct(p.whale_fill_rate, 1)} <span className="text-body">vs {pct(p.habit_fill_rate, 1)}</span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      {signedEur((p.whale_profit_eur - p.habit_profit_eur) / bt.weeks)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="raw-sales" title="Scored on recorded sales only">
          <p className="mx-auto mb-8 max-w-[560px] text-center text-body">
            Whale learns from demand with sell-outs filled back in, so scoring it on that same demand could flatter it.
            This stricter check replays every day against only what the till recorded.
          </p>
          <RawSalesCheck r={bt.raw_sales_check} weeks={bt.weeks} />
        </Section>

        <Section id="calibration" title="Can the forecast's ranges be trusted?">
          <p className="mx-auto mb-8 max-w-[560px] text-center text-body">
            If the forecast says demand will be below X on 80% of days, it should be. Whale&apos;s ranges sit close to
            the diagonal. A model trained on raw sales sits below it: it learned that demand stops when the shelf is
            empty, and systematically under-bakes. We detected sell-outs on {pct(bt.censoring.stockout_days_share)} of
            product-days in this period.
          </p>
          <div className="card p-3 md:p-4">
            <div className="ui p-3 md:p-5">
              <CalibrationChart bt={bt} />
            </div>
          </div>
        </Section>

        <Section id="products" title="Product by product">
          <div className="ui overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-[13px] whitespace-nowrap text-body">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Product</th>
                  <th className="px-3 py-3 text-right font-medium">Price</th>
                  <th className="px-3 py-3 text-right font-medium">Binned, habit</th>
                  <th className="px-3 py-3 text-right font-medium">Binned, Whale</th>
                  <th className="px-3 py-3 text-right font-medium">Missed, habit</th>
                  <th className="px-3 py-3 text-right font-medium">Missed, Whale</th>
                </tr>
              </thead>
              <tbody className="num">
                {bt.per_product.map((p) => (
                  <tr key={p.article} className="border-t border-line">
                    <td className="px-4 py-2 font-sans">{productName(p.article)}</td>
                    <td className="px-3 py-2 text-right">{eur(p.price, 2)}</td>
                    <td className="px-3 py-2 text-right">{int(p.habit_waste)}</td>
                    <td
                      className={`px-3 py-2 text-right ${p.whale_waste <= p.habit_waste ? "text-green-ink" : "text-red-ink"}`}
                    >
                      {int(p.whale_waste)}
                    </td>
                    <td className="px-3 py-2 text-right">{int(p.habit_lost)}</td>
                    <td
                      className={`px-3 py-2 text-right ${p.whale_lost <= p.habit_lost ? "text-green-ink" : "text-red-ink"}`}
                    >
                      {int(p.whale_lost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6 text-center text-body">
            Assumptions and limits are on the{" "}
            <Link href="/method" className="link">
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
  const pts = bt.frontier.whale;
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

function Stat({
  label,
  value,
  sub,
  tone,
  delay,
}: {
  label: string;
  value: string;
  sub?: string;
  tone: string;
  delay: number;
}) {
  return (
    <li className="pop" style={{ animationDelay: `${delay}ms` }}>
      <div className="card h-full px-3 py-5 text-center sm:p-6">
        <p className="text-body">{label}</p>
        <p className={`mx-auto mt-3 inline-flex rounded-full px-3 py-2 sm:px-4 ${tone}`}>
          <RollingNumber text={value} className="figure text-[28px] text-ink sm:text-[40px]" />
        </p>
        {sub && <p className="mt-2 text-[13px] text-body">{sub}</p>}
      </div>
    </li>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-24 md:mt-32">
      <h2 id={id} className="heading mx-auto mb-4 max-w-3xl text-center text-[clamp(2rem,4.2vw,2.75rem)] text-balance">
        {title}
      </h2>
      {children}
    </section>
  );
}

function signedPct(x: number) {
  return `${x > 0 ? "+" : "−"}${Math.abs(Math.round(x * 100))}%`;
}

function signedEur(x: number) {
  return `${x >= 0 ? "+" : "−"}${eur(Math.abs(x))}`;
}

function RawSalesCheck({ r, weeks }: { r: Backtest["raw_sales_check"]; weeks: number }) {
  const rows = [
    {
      label: "Waste",
      habit: kg(r.habit_waste_kg),
      whale: kg(r.whale_waste_kg),
      good: r.whale_waste_kg < r.habit_waste_kg,
    },
    {
      label: "Demand met",
      habit: pct(r.habit_fill_rate, 1),
      whale: pct(r.whale_fill_rate, 1),
      good: r.whale_fill_rate >= r.habit_fill_rate,
    },
    {
      label: "Missed sales",
      habit: int(r.habit_lost_units),
      whale: int(r.whale_lost_units),
      good: r.whale_lost_units <= r.habit_lost_units,
    },
    {
      label: "Profit per week",
      habit: eur(r.habit_profit_eur / weeks),
      whale: eur(r.whale_profit_eur / weeks),
      good: r.whale_profit_eur >= r.habit_profit_eur,
    },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {rows.map((row) => (
        <li key={row.label} className="card p-5 text-center">
          <p className="text-body">{row.label}</p>
          <p className="mt-3">
            <span
              className={`figure inline-flex rounded-full px-3 py-1.5 text-2xl text-ink ${row.good ? "bg-green-soft" : "bg-red-soft"}`}
            >
              {row.whale}
            </span>
          </p>
          <p className="mt-2 text-[13px] text-body">Whale · habit {row.habit}</p>
        </li>
      ))}
    </ul>
  );
}
