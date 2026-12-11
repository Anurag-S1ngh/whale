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


def bake_quantity(q_preds: np.ndarray, quantiles: np.ndarray, cr: np.ndarray | float) -> np.ndarray:
    """Interpolate each row's quantile curve at its critical ratio, round to whole units."""
    cr = np.clip(np.broadcast_to(np.asarray(cr, dtype=float), (q_preds.shape[0],)), quantiles[0], quantiles[-1])
    out = np.array([np.interp(c, quantiles, row) for c, row in zip(cr, q_preds)])
    return np.round(out)
