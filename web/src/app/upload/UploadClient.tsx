"use client";

import { useRef, useState } from "react";
import { ApiUnreachable, uploadCsv } from "@/lib/api";
import type { UploadPlan } from "@/lib/types";
import { eur, int, pct, productName } from "@/lib/format";
import { ApiDown } from "@/components/ApiDown";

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
    <div className="mx-auto max-w-5xl px-6 py-10">
      <p className="num text-xs uppercase tracking-[0.18em] text-crust">Your bakery</p>
      <h1 className="mt-2 font-serif text-4xl tracking-tight">Tomorrow&apos;s bake sheet from your own sales</h1>
      <p className="mt-3 max-w-2xl text-ink-2">
        Export your till&apos;s sales as a CSV with at least 4 weeks of history. Proof uses a portable version of
        its model. It learns only from each product&apos;s own recent pattern, not the French bakery&apos;s seasons
        or menu, so it works for shops and products it has never seen.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-[1.2fr_1fr]">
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
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
            dragging ? "border-crust bg-crust-soft/40" : "border-line bg-card"
          }`}
        >
          <p className="font-serif text-xl">{file ? file.name : "Drop a sales CSV here"}</p>
          <p className="mt-2 text-sm text-ink-2">
            Columns: <span className="num">date, article, quantity</span>, optional{" "}
            <span className="num">time, unit_price</span>
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button onClick={() => input.current?.click()} className="rounded-md bg-ink px-4 py-2 text-paper hover:bg-crust transition-colors">
              Choose file
            </button>
            <button onClick={useSample} className="btn">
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
          <p className="mt-4 text-xs text-ink-2">
            The sample is synthetic: 8 weeks of made-up sales for an imaginary shop.{" "}
            <a href="/sample-sales.csv" download className="underline underline-offset-4">
              Download it
            </a>{" "}
            to see the format.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-card p-5">
          <h2 className="font-serif text-lg">Your economics</h2>
          <Range id="u-cost" label="Cost to bake, share of price" value={cost} min={0.15} max={0.6} step={0.05} set={setCost} />
          <Range id="u-pen" label="Extra penalty on waste" value={penalty} min={0} max={1.5} step={0.1} set={setPenalty} />
          <button onClick={() => run()} disabled={!file || busy} className="btn mt-5 w-full">
            {busy ? "Planning…" : "Re-plan with these numbers"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-waste/40 bg-waste/5 p-4 text-sm text-waste">
          {error.message}
        </p>
      )}

      {plan && (
        <section className="mt-10" aria-labelledby="result">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="result" className="font-serif text-2xl tracking-tight">
              Bake sheet for {plan.date}
            </h2>
            <p className="text-sm text-ink-2">
              From {plan.days_of_history} days of history
              {plan.sold_out_share !== null && ` · sell-outs detected on ${pct(plan.sold_out_share)} of product-days`}
              {!plan.has_time && " · no times in file, so sell-outs can't be detected"}
            </p>
          </div>
          <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-card">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-xs text-ink-2">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Product</th>
                  <th className="px-3 py-3 text-right font-medium">Price</th>
                  <th className="px-3 py-3 text-right font-medium">Likely range</th>
                  <th className="px-3 py-3 text-right font-medium">Expected</th>
                  <th className="px-3 py-3 text-right font-medium">Habit would bake</th>
                  <th className="px-3 py-3 text-right font-medium">Proof: bake</th>
                </tr>
              </thead>
              <tbody className="num">
                {plan.items.map((i) => (
                  <tr key={i.article} className="border-b border-line/60">
                    <td className="px-4 py-2 font-sans">{productName(i.article)}</td>
                    <td className="px-3 py-2 text-right">
                      {i.has_price ? eur(i.price, 2) : <span className="text-ink-2">n/a</span>}
                    </td>
                    <td className="px-3 py-2 text-right text-ink-2">
                      {int(i.low)} to {int(i.high)}
                    </td>
                    <td className="px-3 py-2 text-right">{int(i.median)}</td>
                    <td className="px-3 py-2 text-right">
                      {i.last_4_same_weekday === null ? "n/a" : int(Math.ceil(i.last_4_same_weekday * 1.15))}
                    </td>
                    <td className="px-3 py-2 text-right text-base font-semibold text-crust">{int(i.bake)}</td>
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
          <p className="mt-3 text-xs text-ink-2">
            Proof&apos;s amount can sit below the expected sales. With your numbers, a leftover costs more than a
            missed sale, so it bakes lean and tops up at the 11:00 and 14:00 checks if the day runs hot (see{" "}
            <a href="/today" className="underline underline-offset-4">
              Today
            </a>
            ). Products without a price use €1.00.
          </p>
        </section>
      )}
    </div>
  );
}

function Range(props: { id: string; label: string; value: number; min: number; max: number; step: number; set: (v: number) => void }) {
  return (
    <div className="mt-4">
      <div className="flex justify-between text-sm">
        <label htmlFor={props.id}>{props.label}</label>
        <span className="num">{Math.round(props.value * 100)}%</span>
      </div>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.set(Number(e.target.value))}
        className="mt-2 w-full"
      />
    </div>
  );
}
