"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Backtest } from "@/lib/types";

const axis = { fontSize: 12, fill: "var(--body)" };
const tooltipStyle = { background: "#fff", border: "none", borderRadius: 14, fontSize: 12, boxShadow: "var(--shadow-soft)" };

export function FrontierChart({ bt }: { bt: Backtest }) {
  const series = [
    { key: "habit", name: "Baker's habit (buffer −20% to +50%)", color: "var(--faint)", dash: "4 3" },
    { key: "whale", name: "Whale, one bake at opening", color: "#e0a93a", dash: undefined },
    { key: "whale_replan", name: "Whale, bakes in waves", color: "var(--blue-ink)", dash: undefined },
  ] as const;
  const h = bt.policies.habit;
  const p = bt.policies.whale_replan;
  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
          <CartesianGrid stroke="var(--line)" />
          <XAxis
            type="number"
            dataKey="fill_rate"
            domain={[0.68, 0.98]}
            tickFormatter={(v) => `${Math.round(v * 100)}%`}
            tick={axis}
            label={{ value: "Demand met →", position: "insideBottom", offset: -10, ...axis }}
          />
          <YAxis
            type="number"
            dataKey="waste_kg"
            tickFormatter={(v) => `${(v / 1000).toFixed(0)} t`}
            tick={axis}
            label={{ value: "Waste ↓", angle: -90, position: "insideLeft", ...axis }}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v, n) => [n === "waste_kg" ? `${Math.round(Number(v))} kg` : `${(Number(v) * 100).toFixed(1)}%`, n]}
            labelFormatter={() => ""}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 16 }} />
          {series.map((s) => (
            <Line
              key={s.key}
              data={bt.frontier[s.key]}
              dataKey="waste_kg"
              name={s.name}
              stroke={s.color}
              strokeWidth={s.key === "whale_replan" ? 3 : 2}
              strokeDasharray={s.dash}
              dot={{ r: 2 }}
              isAnimationActive={false}
            />
          ))}
          <ReferenceDot x={h.fill_rate} y={h.waste_kg} r={6} fill="#fff" stroke="var(--ink)" strokeWidth={2} />
          <ReferenceDot x={p.fill_rate} y={p.waste_kg} r={6} fill="var(--blue)" stroke="var(--ink)" strokeWidth={3} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeeklyChart({ bt }: { bt: Backtest }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={bt.weekly_waste_kg} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="week" tick={axis} tickFormatter={(w: string) => w.slice(5)} minTickGap={24} />
          <YAxis tick={axis} tickFormatter={(v) => `${v} kg`} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${Math.round(Number(v))} kg`} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line dataKey="habit" name="Baker's habit" stroke="var(--faint)" strokeDasharray="4 3" dot={false} isAnimationActive={false} />
          <Line dataKey="whale_replan" name="Whale" stroke="var(--blue-ink)" strokeWidth={3} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CalibrationChart({ bt }: { bt: Backtest }) {
  const data = bt.calibration.levels.map((lv, i) => ({
    level: lv,
    ideal: lv,
    corrected: bt.calibration.corrected[i],
    naive: bt.calibration.naive[i],
  }));
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
          <CartesianGrid stroke="var(--line)" />
          <XAxis
            type="number"
            dataKey="level"
            domain={[0, 1]}
            tick={axis}
            tickFormatter={(v) => `${Math.round(v * 100)}%`}
            label={{ value: "Forecast says demand is below this…", position: "insideBottom", offset: -10, ...axis }}
          />
          <YAxis domain={[0, 1]} tick={axis} tickFormatter={(v) => `${Math.round(v * 100)}%`} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${(Number(v) * 100).toFixed(1)}%`} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 16 }} />
          <Line dataKey="ideal" name="Perfectly calibrated" stroke="var(--line)" dot={false} isAnimationActive={false} />
          <Line dataKey="naive" name="Trained on raw sales" stroke="var(--faint)" strokeDasharray="4 3" dot={false} isAnimationActive={false} />
          <Line dataKey="corrected" name="Whale (sell-outs corrected)" stroke="var(--blue-ink)" strokeWidth={3} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
