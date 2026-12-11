"""Build (and cache) everything the replay and the API need from the raw dataset.

The model is trained only on days before TEST_START; every number in the Impact screen comes
from days the model never saw. A second "naive" model is trained on raw sales (no sell-out
correction) so we can show what ignoring sell-outs costs.
"""

from __future__ import annotations

import pickle
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

from whale_ml.censoring import (
    HOURS,
    day_info,
    estimate_demand,
    share_lookup,
    typical_cum_share,
)
from whale_ml.data import (
    RAW_CSV,
    daily_sales,
    hourly_sales,
    load_transactions,
    product_prices,
)
from whale_ml.features import PORTABLE_FEATURES, build_frame
from whale_ml.forecast import DemandForecaster
from whale_ml.products import NOT_BAKED, weight_kg

TEST_START = pd.Timestamp("2022-04-01")
ARTIFACTS = Path(__file__).resolve().parents[2] / "artifacts"
CACHE = ARTIFACTS / "replay.pkl"
CACHE_VERSION = 6


@dataclass
class Replay:
    rows: pd.DataFrame  # one row per (test date, product): demand, qty, stockout, price, kg, habit inputs
    levels: np.ndarray  # quantile levels
    q_preds: np.ndarray  # (n, L) demand range, sell-out corrected model
    q_naive: np.ndarray  # (n, L) demand range, model trained on raw sales
    point: np.ndarray  # (n,) plain mean forecast
    hourly: np.ndarray  # (n, 14) demand per hour 7..20 (sell-out days filled in)
    hourly_sold: np.ndarray  # (n, 14) recorded sales per hour
    share: np.ndarray  # (n, 14) typical cumulative share by end of each hour (train-only curve)
    products: list[str]
    model: DemandForecaster
    portable: DemandForecaster  # for uploads from other bakeries
    version: int = CACHE_VERSION


def select_products(demand: pd.DataFrame, before: pd.Timestamp) -> list[str]:
    """Products that sell steadily (>= 3/day, <= 30% zero days), judged on training data only."""
    train = demand[(demand["date"] < before) & ~demand["article"].isin(NOT_BAKED)]
    stats = train.groupby("article")["qty"].agg(mean="mean", zero_share=lambda s: (s == 0).mean())
    return sorted(stats[(stats["mean"] >= 3) & (stats["zero_share"] <= 0.3)].index)


def _hourly_matrix(rows: pd.DataFrame, hourly: pd.DataFrame, curve: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    """Recorded sales per hour, plus demand per hour where sell-out demand is spread over the
    hours after the last sale, in proportion to the product's normal sales curve."""
    keys = pd.MultiIndex.from_frame(rows[["date", "article"]].astype({"article": str}))
    pivot = hourly.pivot_table(index=["date", "article"], columns="hour", values="qty", aggfunc="sum", fill_value=0)
    sold = pivot.reindex(columns=HOURS, fill_value=0).reindex(keys, fill_value=0).to_numpy(dtype=float)

    demand = sold.copy()
    extra = (rows["value"] - rows["qty"]).to_numpy()
    share = share_lookup(curve, rows["article"].astype(str).to_numpy(), rows["short"].to_numpy())
    inc = np.diff(np.concatenate([np.zeros((len(rows), 1)), share], axis=1), axis=1)
    for i in np.flatnonzero(extra > 0):
        last, close = int(rows["last_hour"].iat[i]), int(rows["close_hour"].iat[i])
        mask = (HOURS > last) & (HOURS <= close)
        w = inc[i] * mask
        w = w / w.sum() if w.sum() > 0 else mask / mask.sum()
        demand[i] += extra[i] * w
    return demand, sold


def build() -> Replay:
    tx = load_transactions()
    daily, hourly = daily_sales(tx), hourly_sales(tx)
    # The "normal day" sales curve is learned from training days only, so nothing from the test
    # period leaks into the sell-out correction the model is trained on.
    train_curve = typical_cum_share(hourly[hourly["date"] < TEST_START])
    demand = estimate_demand(daily, hourly, curve=train_curve)
    products = select_products(demand, TEST_START)
    demand = demand[demand["article"].isin(products)].reset_index(drop=True)

    frame = build_frame(demand, "demand")
    frame_naive = build_frame(demand, "qty")
    train = frame[frame["date"] < TEST_START]
    model = DemandForecaster().fit(train)
    naive = DemandForecaster().fit(frame_naive[frame_naive["date"] < TEST_START])
    portable = DemandForecaster(features=PORTABLE_FEATURES).fit(frame)

    test = frame[frame["date"] >= TEST_START].reset_index(drop=True)
    extra = demand[["date", "article", "qty", "stockout", "last_hour", "close_hour", "short"]].copy()
    extra["article"] = extra["article"].astype(str)
    rows = test.assign(article=test["article"].astype(str)).merge(extra, on=["date", "article"], how="left")
    assert len(rows) == len(test)

    naive_test = frame_naive[frame_naive["date"] >= TEST_START].copy()
    naive_test["article"] = naive_test["article"].astype(str)
    naive_test = rows[["date", "article"]].merge(naive_test, on=["date", "article"], how="left")
    q_naive = naive.predict_quantiles(naive_test.fillna({"scale": 1.0}))

    prices = product_prices(tx).set_index("article")["price"]
    rows["price"] = rows["article"].map(prices).to_numpy()
    rows["kg"] = rows["article"].map(weight_kg).to_numpy()
    rows["habit_base"] = rows["dow4"].fillna(rows["roll7"]).to_numpy()

    hourly_demand, hourly_sold = _hourly_matrix(rows, hourly, train_curve)
    share = share_lookup(train_curve, rows["article"].to_numpy(), rows["short"].to_numpy())

    keep = ["date", "article", "value", "qty", "stockout", "short", "close_hour", "price", "kg",
            "habit_base", "scale", "dow"]
    return Replay(rows=rows[keep].copy(), levels=model.quantiles, q_preds=model.predict_quantiles(test),
                  q_naive=q_naive, point=model.predict_point(test), hourly=hourly_demand,
                  hourly_sold=hourly_sold, share=share, products=products, model=model,
                  portable=portable)


def load(rebuild: bool = False) -> Replay:
    """Cached Replay; rebuilt when the raw data is newer than the cache or the format changed."""
    if not rebuild and CACHE.exists() and CACHE.stat().st_mtime > RAW_CSV.stat().st_mtime:
        rp = pickle.loads(CACHE.read_bytes())
        if getattr(rp, "version", 0) == CACHE_VERSION:
            return rp
    rp = build()
    ARTIFACTS.mkdir(exist_ok=True)
    CACHE.write_bytes(pickle.dumps(rp))
    return rp


__all__ = ["TEST_START", "Replay", "build", "day_info", "load"]
