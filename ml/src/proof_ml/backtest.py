"""Replay past days and compare three ways of deciding how much to bake.

    habit : mean of the same weekday over the last 4 weeks, +15%, rounded up
    plain : point forecast (LightGBM, mean objective), rounded
    proof : demand-range forecast + newsvendor decision at each product's critical ratio

Run: uv run python -m proof_ml.backtest
Writes ml/artifacts/backtest.json for the web app.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd

from proof_ml.censoring import estimate_demand
from proof_ml.data import daily_sales, hourly_sales, load_transactions, product_prices
from proof_ml.features import build_frame
from proof_ml.forecast import DemandForecaster
from proof_ml.newsvendor import bake_quantity, critical_ratio
from proof_ml.products import DEFAULT_COST_RATIO, weight_kg

TEST_START = pd.Timestamp("2022-04-01")
HABIT_BUFFER = 1.15
ARTIFACTS = Path(__file__).resolve().parents[2] / "artifacts"


def select_products(demand: pd.DataFrame, before: pd.Timestamp) -> list[str]:
    """Products that sell steadily (>= 3/day, <= 30% zero days), judged on training data only."""
    train = demand[demand["date"] < before]
    stats = train.groupby("article")["qty"].agg(mean="mean", zero_share=lambda s: (s == 0).mean())
    return sorted(stats[(stats["mean"] >= 3) & (stats["zero_share"] <= 0.3)].index)


def simulate(bake: np.ndarray, demand: np.ndarray, price: np.ndarray, cost: np.ndarray,
             kg: np.ndarray) -> dict[str, float]:
    sold = np.minimum(bake, demand)
    waste = np.maximum(bake - demand, 0)
    lost = np.maximum(demand - bake, 0)
    return {
        "baked_units": float(bake.sum()),
        "sold_units": float(sold.sum()),
        "waste_units": float(waste.sum()),
        "waste_kg": float((waste * kg).sum()),
        "waste_cost_eur": float((waste * cost).sum()),
        "lost_sales_units": float(lost.sum()),
        "lost_margin_eur": float((lost * (price - cost)).sum()),
        "stockout_rate": float((lost >= 1).mean()),
        "fill_rate": float(sold.sum() / demand.sum()),
        "profit_eur": float((sold * price - bake * cost).sum()),
    }


def run(cost_ratio: float = DEFAULT_COST_RATIO, waste_penalty_ratio: float = 0.0) -> dict:
    tx = load_transactions()
    demand = estimate_demand(daily_sales(tx), hourly_sales(tx))
    products = select_products(demand, TEST_START)
    demand = demand[demand["article"].isin(products)]

    frame = build_frame(demand)
    train, test = frame[frame["date"] < TEST_START], frame[frame["date"] >= TEST_START].copy()
    model = DemandForecaster().fit(train)

    prices = product_prices(tx).set_index("article")["price"]
    test["price"] = test["article"].astype(str).map(prices).to_numpy()
    test["cost"] = test["price"] * cost_ratio
    test["kg"] = test["article"].astype(str).map(weight_kg).to_numpy()
    d, p, c, kg = (test[k].to_numpy(dtype=float) for k in ("value", "price", "cost", "kg"))

    habit_base = test["dow4"].fillna(test["roll7"]).to_numpy()
    q_preds = model.predict_quantiles(test)
    cr = critical_ratio(p, c, waste_penalty=p * waste_penalty_ratio)
    policies = {
        "habit": np.ceil(habit_base * HABIT_BUFFER),
        "plain": np.round(model.predict_point(test)),
        "proof": bake_quantity(q_preds, model.quantiles, cr),
    }
    results = {name: simulate(b, d, p, c, kg) for name, b in policies.items()}

    weeks = test["date"].nunique() / 6  # ~6 open days per week
    stock = demand[demand["date"] >= TEST_START]
    summary = {
        "test_period": [str(test["date"].min().date()), str(test["date"].max().date())],
        "open_days": int(test["date"].nunique()),
        "products": products,
        "assumptions": {"cost_ratio": cost_ratio, "habit_buffer": HABIT_BUFFER,
                        "waste_penalty_ratio": waste_penalty_ratio,
                        "critical_ratio_mean": float(np.mean(cr))},
        "censoring": {"stockout_days_share": float(stock["stockout"].mean()),
                      "demand_uplift_units": float((stock["demand"] - stock["qty"]).sum())},
        "policies": results,
        "proof_vs_habit_per_week": {
            "waste_kg_avoided": (results["habit"]["waste_kg"] - results["proof"]["waste_kg"]) / weeks,
            "waste_units_avoided": (results["habit"]["waste_units"] - results["proof"]["waste_units"]) / weeks,
            "profit_gain_eur": (results["proof"]["profit_eur"] - results["habit"]["profit_eur"]) / weeks,
        },
    }
    return summary


def main() -> None:
    summary = run()
    ARTIFACTS.mkdir(exist_ok=True)
    (ARTIFACTS / "backtest.json").write_text(json.dumps(summary, indent=2))

    print(f"test {summary['test_period'][0]} .. {summary['test_period'][1]}, "
          f"{summary['open_days']} open days, {len(summary['products'])} products")
    print(f"sold-out product-days detected: {summary['censoring']['stockout_days_share']:.1%}, "
          f"demand added back: {summary['censoring']['demand_uplift_units']:.0f} units")
    table = pd.DataFrame(summary["policies"]).T
    print(table.round(3).to_string())
    print("\nProof vs habit, per week:", {k: round(v, 1) for k, v in summary["proof_vs_habit_per_week"].items()})


if __name__ == "__main__":
    main()
