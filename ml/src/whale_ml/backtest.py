"""Replay the test period and write ml/artifacts/backtest.json for the web app.

Run: uv run python -m whale_ml.backtest [--rebuild]
"""

from __future__ import annotations

import json
import sys

import numpy as np
import pandas as pd

from whale_ml.newsvendor import bake_quantity, critical_ratio
from whale_ml.pipeline import ARTIFACTS, Replay, load
from whale_ml.policies import (
    SimResult,
    habit_bake,
    metrics,
    simulate_replan,
    simulate_static,
)
from whale_ml.products import DEFAULT_COST_RATIO, DEFAULT_WASTE_PENALTY

HABIT_BUFFER = 0.15
CO2_KG_PER_KG_BREAD = 1.3  # cradle-to-shelf footprint of bread, order of magnitude; see the Method page


def run_policies(rp: Replay, cost_ratio: float = DEFAULT_COST_RATIO,
                 waste_penalty_ratio: float = DEFAULT_WASTE_PENALTY,
                 habit_buffer: float = HABIT_BUFFER, hourly: np.ndarray | None = None) -> dict[str, SimResult]:
    """Simulate every policy. `hourly` overrides the demand they face (default: sell-out corrected)."""
    r = rp.rows
    hourly = rp.hourly if hourly is None else hourly
    price = r["price"].to_numpy()
    cost = price * cost_ratio
    cr = critical_ratio(price, cost, waste_penalty=price * waste_penalty_ratio)
    return {
        "habit": simulate_static(habit_bake(r["habit_base"].to_numpy(), habit_buffer), hourly),
        "plain": simulate_static(np.round(rp.point), hourly),
        "whale_no_censoring": simulate_static(bake_quantity(rp.q_naive, rp.levels, cr), hourly),
        "whale": simulate_static(bake_quantity(rp.q_preds, rp.levels, cr), hourly),
        "whale_replan": simulate_replan(rp.q_preds, rp.levels, cr, hourly, rp.share,
                                        r["close_hour"].to_numpy()),
    }


def _metrics_all(rp: Replay, sims: dict[str, SimResult], cost_ratio: float) -> dict[str, dict[str, float]]:
    price = rp.rows["price"].to_numpy()
    return {k: metrics(s, price, price * cost_ratio, rp.rows["kg"].to_numpy()) for k, s in sims.items()}


def frontier(rp: Replay) -> dict[str, list[dict[str, float]]]:
    """Waste vs. fill rate as each policy's single knob is turned. Lower-right is better."""
    r = rp.rows
    price, kg = r["price"].to_numpy(), r["kg"].to_numpy()
    cost = price * DEFAULT_COST_RATIO
    close = r["close_hour"].to_numpy()

    def point(s: SimResult, knob: float) -> dict[str, float]:
        m = metrics(s, price, cost, kg)
        return {"knob": round(knob, 3), "fill_rate": m["fill_rate"], "waste_kg": m["waste_kg"],
                "stockout_rate": m["stockout_rate"], "profit_eur": m["profit_eur"]}

    habit = [point(simulate_static(habit_bake(r["habit_base"].to_numpy(), b), rp.hourly), b)
             for b in np.round(np.arange(-0.2, 0.51, 0.05), 2)]
    levels = np.round(np.arange(0.3, 0.951, 0.05), 2)
    whale = [point(simulate_static(bake_quantity(rp.q_preds, rp.levels, lv), rp.hourly), lv) for lv in levels]
    replan = [point(simulate_replan(rp.q_preds, rp.levels, np.full(len(r), lv), rp.hourly, rp.share, close), lv)
              for lv in levels]
    return {"habit": habit, "whale": whale, "whale_replan": replan}


def sensitivity(rp: Replay) -> list[dict[str, float]]:
    """Does Whale (with re-planning) still beat habit if our assumptions are off?"""
    out = []
    for cost_ratio in (0.25, 0.35, 0.45):
        for buffer in (0.0, 0.10, 0.15, 0.25):
            sims = run_policies(rp, cost_ratio=cost_ratio, habit_buffer=buffer)
            m = _metrics_all(rp, {"habit": sims["habit"], "whale_replan": sims["whale_replan"]}, cost_ratio)
            out.append({
                "cost_ratio": cost_ratio, "habit_buffer": buffer,
                "habit_waste_kg": m["habit"]["waste_kg"], "whale_waste_kg": m["whale_replan"]["waste_kg"],
                "habit_fill_rate": m["habit"]["fill_rate"], "whale_fill_rate": m["whale_replan"]["fill_rate"],
                "habit_profit_eur": m["habit"]["profit_eur"], "whale_profit_eur": m["whale_replan"]["profit_eur"],
            })
    return out


def _vs_habit(m: dict[str, dict[str, float]]) -> dict[str, float]:
    h, w = m["habit"], m["whale_replan"]
    return {
        "habit_waste_kg": h["waste_kg"], "whale_waste_kg": w["waste_kg"],
        "habit_fill_rate": h["fill_rate"], "whale_fill_rate": w["fill_rate"],
        "habit_profit_eur": h["profit_eur"], "whale_profit_eur": w["profit_eur"],
        "habit_lost_units": h["lost_sales_units"], "whale_lost_units": w["lost_sales_units"],
    }


def penalty_sensitivity(rp: Replay) -> list[dict[str, float]]:
    """The waste penalty is our choice, not data. How do results move if it's changed?"""
    out = []
    for penalty in (0.0, 0.25, 0.5, 1.0):
        sims = run_policies(rp, waste_penalty_ratio=penalty)
        m = _metrics_all(rp, {"habit": sims["habit"], "whale_replan": sims["whale_replan"]}, DEFAULT_COST_RATIO)
        out.append({"waste_penalty_ratio": penalty, **_vs_habit(m)})
    return out


def raw_sales_check(rp: Replay) -> dict[str, float]:
    """Lower bound: replay against recorded sales only, ignoring the sell-out correction entirely.

    The model is trained on corrected demand, so scoring it on corrected demand could flatter it.
    Here every policy faces only what the till actually recorded.
    """
    sims = run_policies(rp, hourly=rp.hourly_sold)
    return _vs_habit(_metrics_all(rp, sims, DEFAULT_COST_RATIO))


def day_by_day(rp: Replay, sims: dict[str, SimResult]) -> dict[str, float]:
    """Share of days on which Whale beats the habit (it doesn't win every day)."""
    kg = rp.rows["kg"].to_numpy()
    df = pd.DataFrame({"date": rp.rows["date"],
                       "hw": sims["habit"].waste * kg, "ww": sims["whale_replan"].waste * kg,
                       "hl": sims["habit"].lost, "wl": sims["whale_replan"].lost})
    d = df.groupby("date").sum()
    return {"less_waste": float((d["ww"] < d["hw"]).mean()),
            "fewer_missed": float((d["wl"] <= d["hl"]).mean()),
            "both": float(((d["ww"] < d["hw"]) & (d["wl"] <= d["hl"])).mean())}


def weekly(rp: Replay, sims: dict[str, SimResult]) -> list[dict]:
    kg = rp.rows["kg"].to_numpy()
    df = pd.DataFrame({"week": rp.rows["date"].dt.to_period("W-SUN").dt.start_time})
    for k in ("habit", "plain", "whale", "whale_replan"):
        df[k] = sims[k].waste * kg
    g = df.groupby("week").sum().reset_index()
    g["week"] = g["week"].dt.strftime("%Y-%m-%d")
    return g.round(2).to_dict(orient="records")


def per_product(rp: Replay, sims: dict[str, SimResult]) -> list[dict]:
    r = rp.rows
    df = pd.DataFrame({"article": r["article"], "demand": sims["habit"].demand, "price": r["price"]})
    for k in ("habit", "whale_replan"):
        df[f"{k}_waste"] = sims[k].waste
        df[f"{k}_lost"] = sims[k].lost
    g = df.groupby("article").agg(price=("price", "last"), demand=("demand", "sum"),
                                  habit_waste=("habit_waste", "sum"), whale_waste=("whale_replan_waste", "sum"),
                                  habit_lost=("habit_lost", "sum"), whale_lost=("whale_replan_lost", "sum"))
    g = g.sort_values("demand", ascending=False).reset_index()
    return g.round(2).to_dict(orient="records")


def calibration(rp: Replay) -> dict[str, list[float]]:
    """Share of product-days where true demand fell at or below each forecast quantile.
    A calibrated forecast sits on the diagonal (the 0.9 quantile covers 90% of days)."""
    d = rp.rows["value"].to_numpy()[:, None]
    return {"levels": rp.levels.tolist(),
            "corrected": (d <= rp.q_preds).mean(axis=0).round(4).tolist(),
            "naive": (d <= rp.q_naive).mean(axis=0).round(4).tolist()}


def matched_service(front: dict[str, list[dict[str, float]]], fill: float) -> dict[str, float | None]:
    """Waste each policy needs to reach the habit's fill rate (linear interpolation on its curve)."""
    out: dict[str, float | None] = {}
    for k, pts in front.items():
        f = np.array([p["fill_rate"] for p in pts])
        w = np.array([p["waste_kg"] for p in pts])
        out[k] = float(np.interp(fill, f, w)) if f.min() <= fill <= f.max() else None
    return out


def summarize(rp: Replay) -> dict:
    sims = run_policies(rp)
    m = _metrics_all(rp, sims, DEFAULT_COST_RATIO)
    dates = rp.rows["date"]
    weeks = ((dates.max() - dates.min()).days + 1) / 7  # calendar weeks covered by the test period
    h, p = m["habit"], m["whale_replan"]
    stock = rp.rows
    front = frontier(rp)
    matched = matched_service(front, h["fill_rate"])
    return {
        "test_period": [str(stock["date"].min().date()), str(stock["date"].max().date())],
        "open_days": int(stock["date"].nunique()),
        "weeks": round(weeks, 1),
        "products": rp.products,
        "assumptions": {"cost_ratio": DEFAULT_COST_RATIO, "habit_buffer": HABIT_BUFFER,
                        "waste_penalty_ratio": DEFAULT_WASTE_PENALTY,
                        "co2_kg_per_kg": CO2_KG_PER_KG_BREAD, "checks": [7, 11, 14]},
        "censoring": {"stockout_days_share": float(stock["stockout"].mean()),
                      "demand_added_units": float((stock["value"] - stock["qty"]).sum())},
        "policies": m,
        "headline": {
            "waste_cut_pct": 1 - p["waste_kg"] / h["waste_kg"],
            "waste_kg_per_week": (h["waste_kg"] - p["waste_kg"]) / weeks,
            "waste_units_per_week": (h["waste_units"] - p["waste_units"]) / weeks,
            "co2_kg_per_week": (h["waste_kg"] - p["waste_kg"]) / weeks * CO2_KG_PER_KG_BREAD,
            "profit_gain_eur_per_week": (p["profit_eur"] - h["profit_eur"]) / weeks,
            "fill_rate_habit": h["fill_rate"], "fill_rate_whale": p["fill_rate"],
        },
        "matched_service": {"fill_rate": h["fill_rate"], "waste_kg": matched,
                            "waste_cut_pct": 1 - matched["whale"] / h["waste_kg"] if matched["whale"] else None},
        "calibration": calibration(rp),
        "penalty_sensitivity": penalty_sensitivity(rp),
        "raw_sales_check": raw_sales_check(rp),
        "days_won": day_by_day(rp, sims),
        "frontier": front,
        "sensitivity": sensitivity(rp),
        "weekly_waste_kg": weekly(rp, sims),
        "per_product": per_product(rp, sims),
    }


def main() -> None:
    rp = load(rebuild="--rebuild" in sys.argv)
    s = summarize(rp)
    ARTIFACTS.mkdir(exist_ok=True)
    (ARTIFACTS / "backtest.json").write_text(json.dumps(s, indent=2))

    print(f"test {s['test_period'][0]} .. {s['test_period'][1]}, {s['open_days']} open days, "
          f"{len(s['products'])} products")
    print(f"sold-out product-days: {s['censoring']['stockout_days_share']:.1%}, "
          f"demand added back: {s['censoring']['demand_added_units']:.0f} units")
    print(pd.DataFrame(s["policies"]).T.round(3).to_string())
    print("matched service:", s["matched_service"])
    rs = s["raw_sales_check"]
    print(f"raw-sales lower bound: waste habit {rs['habit_waste_kg']:.0f} kg vs whale {rs['whale_waste_kg']:.0f} kg, "
          f"fill {rs['habit_fill_rate']:.3f} vs {rs['whale_fill_rate']:.3f}, "
          f"profit {rs['habit_profit_eur']:.0f} vs {rs['whale_profit_eur']:.0f}")
    for row in s["penalty_sensitivity"]:
        print(f"penalty {row['waste_penalty_ratio']:.2f}: waste {row['habit_waste_kg']:.0f}/{row['whale_waste_kg']:.0f} kg, "
              f"fill {row['habit_fill_rate']:.3f}/{row['whale_fill_rate']:.3f}, "
              f"profit {row['habit_profit_eur']:.0f}/{row['whale_profit_eur']:.0f}")
    print("days won:", {k: round(v, 3) for k, v in s["days_won"].items()})
    cal = s["calibration"]
    print("calibration (level: corrected / naive):",
          [(lv, c, n) for lv, c, n in zip(cal["levels"], cal["corrected"], cal["naive"])][::3])
    print("\nheadline:", {k: round(v, 3) for k, v in s["headline"].items()})
    print("\nsensitivity (cost_ratio, buffer -> waste habit/whale, fill habit/whale, profit habit/whale):")
    for row in s["sensitivity"]:
        print(f"  {row['cost_ratio']:.2f} {row['habit_buffer']:.2f} -> "
              f"{row['habit_waste_kg']:7.0f}/{row['whale_waste_kg']:6.0f} kg  "
              f"{row['habit_fill_rate']:.3f}/{row['whale_fill_rate']:.3f}  "
              f"{row['habit_profit_eur']:8.0f}/{row['whale_profit_eur']:8.0f} €")


if __name__ == "__main__":
    main()
