"""Sales are not demand: estimate demand on days a product sold out.

If a product's last sale came early, was it sold out or just a slow afternoon? We ask how
surprising the silence is. Given what sold by the last sale and the share of a normal day's
sales that happen by then, the expected number of sales still to come is

    remaining = sold * (1 - share) / share

Treating later sales as Poisson, P(no further sale) = exp(-remaining). We flag a sell-out
only when that is under 5% (remaining >= 3), then estimate the full day's demand as

    demand_est = sold / share     (capped at MAX_UPLIFT x sold)

Low-volume products rarely get flagged, which is the point: their early last sale is noise.

Sales curves are kept separately for full days and short days (the shop closes ~13:00 on
Sundays and some holidays), because the shape of the day is completely different.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

HOURS = np.arange(7, 21)
MIN_REMAINING = 3.0  # expected sales still to come; exp(-3) ~ 5% chance of silence by luck
MIN_GAP_HOURS = 2  # last sale must be at least this long before the shop's last sale
MAX_UPLIFT = 2.0  # never more than double observed sales
SHORT_DAY_CLOSE = 14  # shop's last sale at or before 14:xx => short day


def day_info(hourly: pd.DataFrame) -> pd.DataFrame:
    """Per date: close hour (last hour with any sale) and whether it was a short day."""
    close = hourly.groupby("date")["hour"].max().rename("close_hour").to_frame()
    close["short"] = close["close_hour"] <= SHORT_DAY_CLOSE
    return close


def typical_cum_share(hourly: pd.DataFrame) -> pd.DataFrame:
    """Index (article, short) x columns hours 7..20: average share of the day's units sold by
    the end of each hour.

    Built from ALL days, sell-out days included. That pulls the curve slightly earlier, so we
    under-detect sell-outs rather than invent demand: the conservative choice. (Keeping only
    days that sold until closing wrongly flags lunch items, whose day naturally ends at 14:00.)
    """
    info = day_info(hourly)
    h = hourly.join(info[["short"]], on="date")
    pivot = h.pivot_table(index=["date", "article", "short"], columns="hour", values="qty",
                          aggfunc="sum", fill_value=0)
    pivot = pivot.reindex(columns=HOURS, fill_value=0)
    cum = pivot.cumsum(axis=1).div(pivot.sum(axis=1), axis=0)
    curve = cum.groupby(level=["article", "short"]).mean()
    curve.columns = [int(c) for c in curve.columns]
    # Fallback for (article, short) combos never seen: use the article's other day type.
    for art in curve.index.get_level_values("article").unique():
        for short in (False, True):
            if (art, short) not in curve.index:
                curve.loc[(art, short), :] = curve.loc[(art, not short)].to_numpy()
    return curve.sort_index()


def share_lookup(curve: pd.DataFrame, articles: np.ndarray, short: np.ndarray) -> np.ndarray:
    """(n, 14) cumulative-share rows for each (article, short) pair."""
    keys = pd.MultiIndex.from_arrays([articles, short.astype(bool)])
    return curve.reindex(keys).to_numpy(dtype=float)


def estimate_demand(daily: pd.DataFrame, hourly: pd.DataFrame,
                    curve: pd.DataFrame | None = None) -> pd.DataFrame:
    """Add `stockout` (bool) and `demand` (float) columns to a daily (date, article, qty) frame."""
    curve = typical_cum_share(hourly) if curve is None else curve
    info = day_info(hourly)
    last = hourly.groupby(["date", "article"])["hour"].max().rename("last_hour")

    out = daily.join(info, on="date").join(last, on=["date", "article"])
    out["short"] = out["short"].fillna(False).astype(bool)
    known = out["last_hour"].notna() & out["article"].isin(curve.index.get_level_values("article"))
    share = np.full(len(out), np.nan)
    idx = np.flatnonzero(known.to_numpy())
    if len(idx):
        rows = share_lookup(curve, out["article"].to_numpy()[idx], out["short"].to_numpy()[idx])
        cols = out["last_hour"].to_numpy()[idx].astype(int) - HOURS[0]
        share[idx] = rows[np.arange(len(idx)), cols]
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
    return out
