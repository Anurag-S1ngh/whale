"""Bake policies, simulated hour by hour against demand.

habit   : same weekday over the last 4 weeks, + buffer, rounded up. All baked at opening.
plain   : point forecast, rounded. All baked at opening.
whale   : demand range + newsvendor at each product's critical ratio. All baked at opening.
replan  : whale, but baked in waves. At opening and at each check (11:00, 14:00):
            1. re-estimate the rest of the day from how sales are tracking vs. the normal curve
            2. bake up to the profit-maximizing level for the rest of the day, but no more than
               what the window until the next check needs at 90% confidence
          Leftovers from early waves carry over, so only the last wave can really cause waste.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from whale_ml.censoring import HOURS
from whale_ml.newsvendor import bake_quantity, quantile_at

CHECKS = (7, 11, 14)
WINDOW_LEVEL = 0.9
Z_WINDOW = 1.2816  # standard normal 90th percentile
PRIOR_UNITS = 10.0  # how many units of evidence before we trust the morning's pace over the forecast


@dataclass
class SimResult:
    bakes: np.ndarray  # (n, 14) units put out at the start of each hour
    sold: np.ndarray  # (n, 14)
    stock_end: np.ndarray  # (n, 14) stock left at the end of each hour
    demand: np.ndarray  # (n,) total demand

    @property
    def baked(self) -> np.ndarray:
        return self.bakes.sum(axis=1)

    @property
    def waste(self) -> np.ndarray:
        return self.stock_end[:, -1]

    @property
    def lost(self) -> np.ndarray:
        return np.maximum(self.demand - self.sold.sum(axis=1), 0)


def simulate_static(bake: np.ndarray, hourly: np.ndarray) -> SimResult:
    n, H = hourly.shape
    bakes = np.zeros((n, H))
    bakes[:, 0] = bake
    return _run(bakes, hourly)


def _run(bakes: np.ndarray, hourly: np.ndarray) -> SimResult:
    stock = np.zeros(len(hourly))
    sold = np.zeros_like(hourly)
    stock_end = np.zeros_like(hourly)
    for h in range(hourly.shape[1]):
        stock += bakes[:, h]
        sold[:, h] = np.minimum(stock, hourly[:, h])
        stock -= sold[:, h]
        stock_end[:, h] = stock
    return SimResult(bakes, sold, stock_end, hourly.sum(axis=1))


def habit_bake(habit_base: np.ndarray, buffer: float = 0.15) -> np.ndarray:
    return np.ceil(np.nan_to_num(habit_base) * (1 + buffer))


def simulate_replan(q_preds: np.ndarray, levels: np.ndarray, cr: np.ndarray, hourly: np.ndarray,
                    share: np.ndarray, close_hour: np.ndarray, checks: tuple[int, ...] = CHECKS) -> SimResult:
    n, H = hourly.shape
    median = quantile_at(q_preds, levels, 0.5)
    bakes, sold, stock_end = np.zeros((n, H)), np.zeros((n, H)), np.zeros((n, H))
    stock = np.zeros(n)

    for h, hour in enumerate(HOURS):
        if hour in checks:
            open_now = hour <= close_hour
            before = share[:, h - 1] if h > 0 else np.zeros(n)
            later = [c for c in checks if c > hour]
            nxt = later[0] if later else None
            # A later check only counts if the shop is still open then.
            has_next = (close_hour >= nxt) if nxt is not None else np.zeros(n, dtype=bool)
            upto_next = share[:, nxt - HOURS[0] - 1] if nxt is not None else np.ones(n)

            # 1. How is today tracking? Shrink toward the forecast when there is little evidence.
            observed = sold[:, :h].sum(axis=1)
            expected = median * before
            sold_out = (h > 0) & (stock <= 0) & (observed > 0)
            pace = np.divide(observed, expected, out=np.ones(n), where=expected > 0)
            pace = np.where(sold_out, np.maximum(pace, 1.0), pace)
            w = expected / (expected + PRIOR_UNITS)
            pace = w * pace + (1 - w)

            rest = np.clip(1 - before, 0, 1)
            q_rest = q_preds * (rest * pace)[:, None]
            target = bake_quantity(q_rest, levels, cr)

            # 2. Don't bake past what the window until the next check needs.
            frac = np.divide(upto_next - before, rest, out=np.ones(n), where=rest > 0)
            med_rest = quantile_at(q_rest, levels, 0.5)
            window = frac * quantile_at(q_rest, levels, WINDOW_LEVEL) + Z_WINDOW * np.sqrt(
                np.clip(frac * (1 - frac) * med_rest, 0, None))
            target = np.where(has_next, np.minimum(target, np.ceil(window)), target)

            add = np.where(open_now, np.maximum(np.round(target - stock), 0), 0)
            bakes[:, h] = add
            stock = stock + add
        sold[:, h] = np.minimum(stock, hourly[:, h])
        stock = stock - sold[:, h]
        stock_end[:, h] = stock
    return SimResult(bakes, sold, stock_end, hourly.sum(axis=1))


def metrics(r: SimResult, price: np.ndarray, cost: np.ndarray, kg: np.ndarray) -> dict[str, float]:
    sold = r.sold.sum(axis=1)
    return {
        "baked_units": float(r.baked.sum()),
        "sold_units": float(sold.sum()),
        "waste_units": float(r.waste.sum()),
        "waste_kg": float((r.waste * kg).sum()),
        "waste_cost_eur": float((r.waste * cost).sum()),
        "lost_sales_units": float(r.lost.sum()),
        "lost_margin_eur": float((r.lost * (price - cost)).sum()),
        "stockout_rate": float((r.lost >= 1).mean()),
        "fill_rate": float(sold.sum() / r.demand.sum()),
        "profit_eur": float((sold * price - r.baked * cost).sum()),
    }
