"""Turn a demand range into a bake quantity by weighing waste against lost sales.

Baking one unit too many costs its production cost (plus any penalty you put on waste).
Baking one too few costs the margin you didn't earn. The profit-maximizing amount is the
demand quantile at the critical ratio:

    CR = underage / (underage + overage) = (price - cost) / (price + waste_penalty)
"""

from __future__ import annotations

import numpy as np


def critical_ratio(price: np.ndarray | float, cost: np.ndarray | float,
                   waste_penalty: np.ndarray | float = 0.0) -> np.ndarray:
    underage = np.asarray(price) - np.asarray(cost)
    overage = np.asarray(cost) + np.asarray(waste_penalty)
    return underage / (underage + overage)


def quantile_at(q_preds: np.ndarray, levels: np.ndarray, level: np.ndarray | float) -> np.ndarray:
    """Linear interpolation of each row's quantile curve at its own level (vectorized)."""
    n = q_preds.shape[0]
    lv = np.clip(np.broadcast_to(np.asarray(level, dtype=float), (n,)), levels[0], levels[-1])
    i = np.clip(np.searchsorted(levels, lv, side="right") - 1, 0, len(levels) - 2)
    t = (lv - levels[i]) / (levels[i + 1] - levels[i])
    rows = np.arange(n)
    return q_preds[rows, i] * (1 - t) + q_preds[rows, i + 1] * t


def bake_quantity(q_preds: np.ndarray, levels: np.ndarray, cr: np.ndarray | float) -> np.ndarray:
    """Profit-maximizing whole-unit bake quantity per row."""
    return np.round(quantile_at(q_preds, levels, cr))
