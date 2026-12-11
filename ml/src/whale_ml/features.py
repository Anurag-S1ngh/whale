"""Feature frame for day-ahead demand forecasting.

Everything is scale-free: targets and lags are divided by each product's trailing 28-day mean,
so one global model serves a 200/day baguette and a 4/day kouign-amann alike.
"""

from __future__ import annotations

import holidays
import numpy as np
import pandas as pd

LAGS = (1, 2, 7, 14, 21, 28)
FEATURES = [
    "article",
    "dow",
    "month",
    "doy",
    "is_holiday",
    "is_preholiday",
    "closed_yesterday",
    *[f"lag_{k}_r" for k in LAGS],
    "dow4_r",
    "roll7_r",
    "log_scale",
]

# For other bakeries: no product identity, no calendar or French holidays (they encode this one
# town's tourist seasons), only the shop's own recent pattern.
PORTABLE_FEATURES = [
    "dow",
    "closed_yesterday",
    *[f"lag_{k}_r" for k in LAGS],
    "dow4_r",
    "roll7_r",
    "log_scale",
]


def build_frame(demand: pd.DataFrame, value_col: str = "demand") -> pd.DataFrame:
    """One row per (open date, article) with features, `scale`, and `target` (= value / scale)."""
    cal = pd.date_range(demand["date"].min(), demand["date"].max(), freq="D")
    open_days = set(demand["date"].unique())
    fr = holidays.France(years=range(cal.min().year, cal.max().year + 2))

    parts = []
    for art, g in demand.groupby("article", sort=True):
        s = g.set_index("date")[value_col].reindex(cal)
        prev = s.shift(1)
        f = pd.DataFrame({"date": cal, "article": art, "value": s.to_numpy()})
        for k in LAGS:
            f[f"lag_{k}"] = s.shift(k).to_numpy()
        f["dow4"] = pd.concat([s.shift(k) for k in (7, 14, 21, 28)], axis=1).mean(axis=1).to_numpy()
        f["roll7"] = prev.rolling(7, min_periods=3).mean().to_numpy()
        f["roll28"] = prev.rolling(28, min_periods=10).mean().to_numpy()
        parts.append(f)
    f = pd.concat(parts, ignore_index=True)

    f = f[f["date"].isin(open_days)].copy()
    f["scale"] = f["roll28"].clip(lower=1.0)
    f["log_scale"] = np.log(f["scale"])
    for k in LAGS:
        f[f"lag_{k}_r"] = f[f"lag_{k}"] / f["scale"]
    f["dow4_r"] = f["dow4"] / f["scale"]
    f["roll7_r"] = f["roll7"] / f["scale"]
    f["target"] = f["value"] / f["scale"]

    f["dow"] = f["date"].dt.day_of_week
    f["month"] = f["date"].dt.month
    f["doy"] = f["date"].dt.day_of_year
    f["is_holiday"] = f["date"].map(lambda d: d in fr).astype(int)
    f["is_preholiday"] = f["date"].map(lambda d: (d + pd.Timedelta(days=1)) in fr).astype(int)
    f["closed_yesterday"] = f["lag_1"].isna().astype(int)
    f["article"] = f["article"].astype("category")

    # Need at least ~4 weeks of history for the scale to mean anything.
    return f[f["roll28"].notna()].reset_index(drop=True)
