"use client";

import { useRef, useState } from "react";
import { ApiUnreachable, uploadCsv } from "@/lib/api";
import type { UploadPlan } from "@/lib/types";
import { eur, int, pct, productName } from "@/lib/format";
import { ApiDown } from "@/components/ApiDown";
import { PageHero } from "@/components/PageHero";

export function UploadClient() {
  const [file, setFile] = useState<File | null>(null);
  const [cost, setCost] = useState(0.35);
  const [penalty, setPenalty] = useState(0.5);
  const [plan, setPlan] = useState<UploadPlan | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function run(f: File | null = file) {
    if (!f) return;
    setBusy(true);
    setError(null);
    try {
      setPlan(await uploadCsv(f, cost, penalty));
    } catch (e) {
      setError(e as Error);
      setPlan(null);
    } finally {
      setBusy(false);
    }
  }

  async function useSample() {
    const res = await fetch("/sample-sales.csv");
    const f = new File([await res.blob()], "sample-sales.csv", { type: "text/csv" });
    setFile(f);
    run(f);
  }

  if (error instanceof ApiUnreachable) return <ApiDown message={error.message} />;

  const totalBake = plan?.items.reduce((s, i) => s + i.bake, 0) ?? 0;
  const totalHabit = plan?.items.reduce((s, i) => s + Math.ceil((i.last_4_same_weekday ?? 0) * 1.15), 0) ?? 0;

  return (
    <>
      <PageHero eyebrow="Your bakery" title="Tomorrow's bake sheet from your own sales">
        <p>
          Export your till&apos;s sales as a CSV with at least 4 weeks of history. Proof uses a portable version of its
          model. It learns only from each product&apos;s own recent pattern, not the French bakery&apos;s seasons or
          menu, so it works for shops and products it has never seen.
        </p>
      </PageHero>

      <div className="mx-auto max-w-6xl px-5 pb-24 md:px-8">
        <div className="-mt-8 grid gap-4 md:grid-cols-[1.25fr_1fr]">
          <div className="rise rounded-[32px] bg-aqua p-4 md:p-6">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files[0];
                if (f) {
                  setFile(f);
                  run(f);
                }
              }}
              className={`flex h-full flex-col items-center justify-center rounded-[20px] border-2 border-dashed p-8 text-center transition-colors md:p-10 ${
                dragging ? "border-forest bg-bright/50" : "border-transparent bg-white"
              }`}
            >
              <p className="text-[22px] font-semibold break-all text-ink">
                {file ? file.name : "Drop a sales CSV here"}
              </p>
              <p className="mt-2 text-body">
                Columns: <span className="num">date, article, quantity</span>, optional{" "}
                <span className="num">time, unit_price</span>
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button onClick={() => input.current?.click()} className="pill pill-primary">
                  Choose file
                </button>
                <button onClick={useSample} className="pill pill-ghost">
                  Try a sample bakery
                </button>
              </div>
              <input
                ref={input}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                aria-label="Sales CSV"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setFile(f);
                  run(f);
                }}
              />
              <p className="mt-5 text-sm text-body">
                The sample is synthetic: 8 weeks of made-up sales for an imaginary shop.{" "}
                <a href="/sample-sales.csv" download className="link text-forest">
                  Download it
                </a>{" "}
                to see the format.
              </p>
            </div>
          </div>

          <div className="rise on-dark rounded-[32px] bg-charcoal p-7 text-white" style={{ animationDelay: "100ms" }}>
            <h2 className="text-[22px] font-semibold text-bright">Your economics</h2>
            <Range
              id="u-cost"
              label="Cost to bake, share of price"
              value={cost}
              min={0.15}
              max={0.6}
              step={0.05}
              set={setCost}
            />
            <Range
              id="u-pen"
              label="Extra penalty on waste"
              value={penalty}
              min={0}
              max={1.5}
              step={0.1}
              set={setPenalty}
            />
            <button onClick={() => run()} disabled={!file || busy} className="pill pill-bright mt-6 w-full">
              {busy ? "Planning…" : "Re-plan with these numbers"}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-6 rounded-3xl bg-danger-soft p-5 font-semibold text-danger">
            {error.message}
          </p>
        )}

        {plan && (
          <section className="mt-16" aria-labelledby="result">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="result" className="display text-[clamp(2rem,4.5vw,3.25rem)] text-ink">
                Bake sheet for {plan.date}
              </h2>
              <p className="text-body">
                From {plan.days_of_history} days of history
                {plan.sold_out_share !== null && ` · sell-outs detected on ${pct(plan.sold_out_share)} of product-days`}
                {!plan.has_time && " · no times in file, so sell-outs can't be detected"}
              </p>
            </div>
            <div className="sheet mt-6 overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm">
                <thead className="text-sm text-body">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Product</th>
                    <th className="px-3 py-3 text-right font-semibold">Price</th>
                    <th className="px-3 py-3 text-right font-semibold">Likely range</th>
                    <th className="px-3 py-3 text-right font-semibold">Expected</th>
                    <th className="px-3 py-3 text-right font-semibold">Habit would bake</th>
                    <th className="px-3 py-3 text-right font-semibold">Proof: bake</th>
                  </tr>
                </thead>
                <tbody className="num">
                  {plan.items.map((i) => (
                    <tr key={i.article} className="border-t border-line">
                      <td className="px-4 py-2 font-sans">{productName(i.article)}</td>
                      <td className="px-3 py-2 text-right">
                        {i.has_price ? eur(i.price, 2) : <span className="text-body">n/a</span>}
                      </td>
                      <td className="px-3 py-2 text-right text-body">
                        {int(i.low)} to {int(i.high)}
                      </td>
                      <td className="px-3 py-2 text-right">{int(i.median)}</td>
                      <td className="px-3 py-2 text-right">
                        {i.last_4_same_weekday === null ? "n/a" : int(Math.ceil(i.last_4_same_weekday * 1.15))}
                      </td>
                      <td className="px-3 py-2 text-right figure text-2xl text-forest">{int(i.bake)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="num">
                    <td className="px-4 py-3 font-sans font-semibold">Total</td>
                    <td />
                    <td />
                    <td className="px-3 py-3 text-right">{int(plan.items.reduce((s, i) => s + i.median, 0))}</td>
                    <td className="px-3 py-3 text-right">{int(totalHabit)}</td>
                    <td className="px-3 py-3 text-right font-semibold">{int(totalBake)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="mt-4 max-w-3xl text-body">
              Proof&apos;s amount can sit below the expected sales. With your numbers, a leftover costs more than a
              missed sale, so it bakes lean and tops up at the 11:00 and 14:00 checks if the day runs hot (see{" "}
              <a href="/today" className="link text-forest">
                Today
              </a>
              ). Products without a price use €1.00.
            </p>
          </section>
        )}
      </div>
    </>
  );
}

function Range(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  set: (v: number) => void;
}) {
  return (
    <div className="mt-5">
      <div className="flex justify-between gap-3 text-sm font-semibold">
        <label htmlFor={props.id}>{props.label}</label>
        <span className="figure text-lg text-bright">{Math.round(props.value * 100)}%</span>
      </div>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.set(Number(e.target.value))}
        className="mt-1 h-11 w-full"
      />
    </div>
  );
}
