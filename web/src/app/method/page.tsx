import type { Metadata } from "next";
import data from "@/data/backtest.json";
import type { Backtest } from "@/lib/types";
import { kg, pct } from "@/lib/format";
import { PageHero } from "@/components/PageHero";

export const metadata: Metadata = { title: "Method · Whale" };

const bt = data as unknown as Backtest;

export default function MethodPage() {
  const a = bt.assumptions;
  return (
    <article>
      <PageHero eyebrow="Method" title="How we measured it, and what we assumed" cast={[1, 0]} />
      <div className="mx-auto max-w-[640px] px-5 md:px-8">
        <H>The problem</H>
        <P>
          Independent bakeries decide every morning how much of each item to bake, usually from memory of recent weeks
          plus a safety margin. Bread and pastries don&apos;t keep. Whatever isn&apos;t sold by closing is binned or
          given away. Under-bake, and customers walk out empty-handed. Whale targets the bake decision itself, which is
          the point where the waste is created.
        </P>

        <H>Data</H>
        <P>
          Kaggle &quot;French bakery daily sales&quot; by Matthieu Gimbert: 234,005 line items from one French bakery, 2
          Jan 2021 to 30 Sep 2022, with date, time, product, quantity and price. After removing duplicates, refunds,
          bags and drinks, we model the {bt.products.length} products that sell at least 3 a day on 70% or more of days.
          Training data ends 31 Mar 2022. Every number on the Impact page comes from {bt.open_days} later days the model
          never saw.
        </P>

        <H>1. Sales are not demand</H>
        <P>
          When a product sells out, the records stop and the extra demand is invisible. A model trained on raw sales
          learns that demand stops when the shelf is empty, and under-bakes forever. For each product and day, we
          compare the time of its last sale with the share of a normal day&apos;s sales that happen by then. If, at the
          normal pace, at least 3 more sales were expected (a 5% chance of silence by luck), we call it a sell-out and
          scale demand up by the missing share, capped at double. Sunday and holiday short days get their own sales
          curve, and every curve is learned from training days only, so the test period never leaks into training.
          Result: sell-outs on {pct(bt.censoring.stockout_days_share)} of product-days in the test period. Croissants
          and pains au chocolat sell out on about one day in four, usually before noon. In summer 2022 croissants sold
          out on nearly half of all days.
        </P>

        <H>2. Forecast a range</H>
        <P>
          One LightGBM model per quantile (5th to 95th percentile) predicts tomorrow&apos;s demand for every product.
          The inputs are the day of week, month, French public holidays, and recent demand at lags of 1, 2, 7, 14, 21
          and 28 days. All of them are divided by the product&apos;s 28-day average, so the same model serves a
          200-a-day baguette and a 4-a-day kouign-amann, and products it has never seen. Calibration on the test period:
          the 50th percentile covers {pct(bt.calibration.corrected[9], 1)} of days (raw-sales model:{" "}
          {pct(bt.calibration.naive[9], 1)}).
        </P>
        <P>
          Uploads from other bakeries use a <em>portable</em> version of the model. It has no month, day-of-year, French
          holidays or product identity, because those would carry this seaside town&apos;s tourist seasons into someone
          else&apos;s shop. It learns only from the shop&apos;s own recent pattern.
        </P>

        <H>3. Pick the amount that pays (newsvendor)</H>
        <P>
          Baking one too many costs the bake cost <em>c</em> plus a waste penalty <em>w</em>. Baking one too few costs
          the margin <em>p − c</em>. The expected-profit-maximizing quantity is the demand quantile at
        </P>
        <div className="card my-6 p-3 md:p-4">
          <pre className="ui figure overflow-x-auto px-6 py-8 text-center text-[clamp(1.5rem,4vw,2.25rem)] text-ink">
            CR = (p − c) / (p + w)
          </pre>
        </div>
        <P>
          Defaults: <em>c</em> = {Math.round(a.cost_ratio * 100)}% of price (a typical artisan-bakery food-cost ratio)
          and <em>w</em> = {Math.round(a.waste_penalty_ratio * 100)}% of price. The penalty stands for disposal and the
          bakery&apos;s own wish to waste less. With it, a croissant at €1.20 has CR ≈ 0.43. Both are sliders in the
          app.
        </P>

        <H>4. Bake in waves</H>
        <P>
          At opening and at{" "}
          {a.checks
            .slice(1)
            .map((c) => `${c}:00`)
            .join(" and ")}
          , Whale compares sales so far with what a normal day would have sold by then. It updates the rest-of-day
          forecast, leaning on the forecast while there&apos;s little evidence. It then bakes up to the newsvendor level
          for the rest of the day, but no more than the window until the next check needs at 90% confidence. Leftovers
          carry over, so early waves rarely cause waste.
        </P>

        <H>5. Replay</H>
        <P>
          Each policy&apos;s bakes go on the shelf, and that day&apos;s real hourly demand takes from it. Unmet demand
          is a lost sale, and stock left at closing is waste. The baseline is the baker&apos;s habit: average of the
          same weekday over the last 4 weeks, plus {Math.round(a.habit_buffer * 100)}%, baked at opening. The
          sensitivity grid on the Impact page varies the buffer from 0% to 25% and the cost from 25% to 45%. Whale wins
          in every cell.
        </P>

        <div className="pop mt-14 rounded-[24px] bg-yellow-soft p-7 md:p-9">
          <h2 className="heading text-[22px]">How we&apos;d measure it in a real shop</h2>
          <p className="mt-3 text-ink">
            A 4-week pilot. Weeks 1–2 the baker bakes as usual and weighs the end-of-day bin per product. Weeks 3–4 they
            follow Whale&apos;s sheet. We compare kg binned per week and the share of product-days that sold out before
            17:00 (from the till&apos;s last-sale times). Success: at least 30% less waste with no increase in
            sell-outs. The replay predicts about {kg(bt.headline.waste_kg_per_week)} a week for this shop.
          </p>
        </div>

        <H>Limits, stated plainly</H>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-body marker:text-faint">
          <li>
            The dataset has no waste records. Waste is simulated from each policy&apos;s bake against estimated demand.
            The habit baseline is our model of a baker, not this baker&apos;s actual records.
          </li>
          <li>
            Demand on sell-out days is estimated. The correction is conservative: it is capped at double, and the
            typical curve includes sell-out days, which makes us under-detect.
          </li>
          <li>
            Unit weights are estimates (e.g. baguette 250 g, croissant 60 g). Costs are a single ratio of price, not
            per-recipe.
          </li>
          <li>
            CO₂e uses {a.co2_kg_per_kg} kg per kg of bread: the figure for refined bread cited in the &quot;Bread from
            Europe&quot; scientific report on cereals and bread (2018, from Blonk Consultants). Studies range from 0.5
            to 6.6 kg (Notarnicola et al., J. Cleaner Production, 2017). Butter pastries sit higher, so this is
            conservative.
          </li>
          <li>
            Whale doesn&apos;t win every day: it wastes less than the habit on {pct(bt.days_won.less_waste)} of days and
            misses no more sales on {pct(bt.days_won.fewer_missed)}. The gains are averages over {bt.open_days} days.
            The Impact page also scores every policy on recorded sales only, as a stricter check.
          </li>
          <li>
            Re-planning assumes the baker can put out a small extra batch within the hour at 11:00 and 14:00, which is
            normal for par-baked or proofed dough, less so for long-fermented loaves.
          </li>
        </ul>
      </div>
    </article>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="heading mt-14 text-[clamp(1.6rem,3.4vw,2rem)] text-balance">{children}</h2>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-body">{children}</p>;
}
