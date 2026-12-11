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
      <div className="print:hidden">
        <PageHero eyebrow="Your bakery" title="Tomorrow's bake sheet from your own sales" cast={[3, 2]}>
          <p>
            Export your till&apos;s sales as a CSV with at least 4 weeks of history. Whale uses a portable version of
            its model. It learns only from each product&apos;s own recent pattern, not the French bakery&apos;s seasons
            or menu, so it works for shops and products it has never seen.
          </p>
        </PageHero>
      </div>

      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="grid gap-4 print:hidden md:grid-cols-[1.25fr_1fr]">
          <div className="pop card p-3 md:p-4">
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
              className={`flex h-full flex-col items-center justify-center rounded-[20px] border-2 border-dashed bg-white p-8 text-center shadow-soft transition-colors md:p-10 ${
                dragging ? "border-blue-ink bg-blue-soft" : "border-transparent"
              }`}
            >
              <p className="heading text-[22px] break-all">{file ? file.name : "Drop a sales CSV here"}</p>
              <p className="mt-2 text-body">
                Columns: <span className="num">date, article, quantity</span>, optional{" "}
                <span className="num">time, unit_price</span>
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button onClick={() => input.current?.click()} className="pill pill-primary">
                  Choose file
                </button>
                <button onClick={useSample} className="pill pill-secondary">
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
              <p className="mt-5 text-[13px] text-body">
                The sample is synthetic: 8 weeks of made-up sales for an imaginary shop.{" "}
                <a href="/sample-sales.csv" download className="link">
                  Download it
                </a>{" "}
                to see the format.
              </p>
            </div>
          </div>

          <div className="pop card p-6" style={{ animationDelay: "100ms" }}>
            <h2 className="heading text-[22px]">Your economics</h2>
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
            <button onClick={() => run()} disabled={!file || busy} className="pill pill-primary mt-6 w-full">
              {busy ? "Planning…" : "Re-plan with these numbers"}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="pop mt-6 rounded-[20px] bg-red-soft p-5 font-medium text-red-ink print:hidden">
            {error.message}
          </p>
        )}

        {plan && (
          <section className="pop mt-20 print:mt-0 print:animate-none" aria-labelledby="result">
            <div className="text-center">
              <h2 id="result" className="heading text-[clamp(2rem,4.2vw,2.75rem)]">
                Bake sheet for {plan.date}
              </h2>
              <p className="mt-3 text-body">
                From {plan.days_of_history} days of history
                {plan.sold_out_share !== null && ` · sell-outs detected on ${pct(plan.sold_out_share)} of product-days`}
                {!plan.has_time && " · no times in file, so sell-outs can't be detected"}
              </p>
              <button type="button" onClick={() => window.print()} className="pill pill-primary mt-5 print:hidden">
                <PrintIcon />
                Print bake sheet
              </button>
            </div>
            <div className="ui mt-8 overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm">
                <thead className="text-[13px] whitespace-nowrap text-body">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Product</th>
                    <th className="px-3 py-3 text-right font-medium">Price</th>
                    <th className="px-3 py-3 text-right font-medium">Likely range</th>
                    <th className="px-3 py-3 text-right font-medium">Expected</th>
                    <th className="px-3 py-3 text-right font-medium">Habit would bake</th>
                    <th className="px-3 py-3 text-right font-medium">Whale: bake</th>
                    <th className="hidden px-3 py-3 text-right font-medium print:table-cell">Baked</th>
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
                      <td className="px-3 py-2 text-right">
                        <span className="figure inline-flex min-w-12 justify-center rounded-full bg-blue-soft px-3 py-1.5 text-xl text-ink">
                          {int(i.bake)}
                        </span>
                      </td>
                      <td className="hidden px-3 py-2 print:table-cell">
                        <span className="ml-auto block h-6 w-16 rounded-md border border-faint" />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="num">
                    <td className="px-4 py-3 font-sans font-medium">Total</td>
                    <td />
                    <td />
                    <td className="px-3 py-3 text-right">{int(plan.items.reduce((s, i) => s + i.median, 0))}</td>
                    <td className="px-3 py-3 text-right">{int(totalHabit)}</td>
                    <td className="px-3 py-3 text-right font-medium">{int(totalBake)}</td>
                    <td className="hidden print:table-cell" />
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="mx-auto mt-6 max-w-[640px] text-center text-body print:hidden">
              Whale&apos;s amount can sit below the expected sales. With your numbers, a leftover costs more than a
              missed sale, so it bakes lean and tops up at the 11:00 and 14:00 checks if the day runs hot (see{" "}
              <a href="/today" className="link">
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
      <div className="flex justify-between gap-3">
        <label htmlFor={props.id} className="font-medium text-ink">
          {props.label}
        </label>
        <span className="figure rounded-full bg-white px-3 py-1 text-base text-ink">
          {Math.round(props.value * 100)}%
        </span>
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

function PrintIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        d="M4 2.5h8v3H4zM3 6.5h10a1.5 1.5 0 0 1 1.5 1.5v3.5H12V14H4v-2.5H1.5V8A1.5 1.5 0 0 1 3 6.5Zm2.5 4V12.5h5V10.5z"
        fill="currentColor"
      />
    </svg>
  );
}
