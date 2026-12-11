"""Sales are not demand: estimate demand on days a product sold out.

If a product's last sale came early, was it sold out or just a slow afternoon? We ask how
surprising the silence is. Given what sold by the last sale and the share of a normal day's
sales that happen by then, the expected number of sales still to come is

    remaining = sold * (1 - share) / share

Treating later sales as Poisson, P(no further sale) = exp(-remaining). We flag a sell-out
only when that is under 5% (remaining >= 3), then estimate the full day's demand as

    demand_est = sold / share     (capped at MAX_UPLIFT x sold)

Low-volume products rarely get flagged, which is the point: their early last sale is noise.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

HOURS = np.arange(7, 21)
MIN_REMAINING = 3.0  # expected sales still to come; exp(-3) ~ 5% chance of silence by luck
MIN_GAP_HOURS = 2  # last sale must be at least this long before the shop's last sale
MAX_UPLIFT = 2.0  # never more than double observed sales


def typical_cum_share(hourly: pd.DataFrame) -> pd.DataFrame:
    """Per article, average share of the day's units sold by the end of each hour.

    Uses only days where the product kept selling into the shop's last two hours, so the
    curve reflects unconstrained demand rather than sell-outs.
    """
    close = hourly.groupby("date")["hour"].max().rename("close_hour")
    last = hourly.groupby(["date", "article"])["hour"].max().rename("last_hour").reset_index()
    last = last.join(close, on="date")
    full_days = last[last["last_hour"] >= last["close_hour"] - 1][["date", "article"]]

    h = hourly.merge(full_days, on=["date", "article"])
    pivot = h.pivot_table(index=["date", "article"], columns="hour", values="qty", aggfunc="sum", fill_value=0)
    pivot = pivot.reindex(columns=HOURS, fill_value=0)
    cum = pivot.cumsum(axis=1).div(pivot.sum(axis=1), axis=0)
    curve = cum.groupby(level="article").mean()
    curve.columns = [int(c) for c in curve.columns]
    return curve


def estimate_demand(daily: pd.DataFrame, hourly: pd.DataFrame) -> pd.DataFrame:
    """Add `stockout` (bool) and `demand` (float) columns to a daily (date, article, qty) frame."""
    curve = typical_cum_share(hourly)
    close = hourly.groupby("date")["hour"].max().rename("close_hour")
    last = hourly.groupby(["date", "article"])["hour"].max().rename("last_hour")

    out = daily.join(close, on="date").join(last, on=["date", "article"])
    share = np.full(len(out), np.nan)
    known = out["last_hour"].notna() & out["article"].isin(curve.index)
    idx = np.flatnonzero(known.to_numpy())
    arts = out["article"].to_numpy()[idx]
    hrs = out["last_hour"].to_numpy()[idx].astype(int)
    share[idx] = [curve.at[a, h] for a, h in zip(arts, hrs)]
    out["share_by_last_sale"] = share

    s = out["share_by_last_sale"].clip(lower=1e-6, upper=1.0)
    out["expected_remaining"] = out["qty"] * (1 - s) / s
    out["stockout"] = (
        known
        & (out["last_hour"] <= out["close_hour"] - MIN_GAP_HOURS)
        & (out["expected_remaining"] >= MIN_REMAINING)
    )
    uplift = np.clip(1.0 / s, 1.0, MAX_UPLIFT)
    out["demand"] = np.where(out["stockout"], out["qty"] * uplift, out["qty"]).astype(float)
    return out.drop(columns=["close_hour"])
