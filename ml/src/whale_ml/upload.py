"""Plan tomorrow for any bakery from its own sales CSV, using the trained (scale-free) model.

Accepted columns (case-insensitive, extra columns ignored):
    date, article (or product/item), quantity (or qty), optional time, optional price / unit_price
Rows can be single sales (with time) or daily totals. Needs >= 28 days of history.
"""

from __future__ import annotations

import io

import numpy as np
import pandas as pd

from whale_ml.censoring import estimate_demand
from whale_ml.data import daily_sales
from whale_ml.features import build_frame
from whale_ml.forecast import DemandForecaster
from whale_ml.newsvendor import bake_quantity, critical_ratio, quantile_at
from whale_ml.products import weight_kg

ALIASES = {
    "article": ("article", "product", "item", "name"),
    "qty": ("quantity", "qty", "units", "sold"),
    "price": ("unit_price", "price"),
    "date": ("date", "day"),
    "time": ("time", "hour"),
}
MAX_ROWS = 2_000_000


class UploadError(ValueError):
    pass


def _parse_price(s: pd.Series) -> pd.Series:
    if s.dtype == object or str(s.dtype).startswith("str"):
        s = s.astype(str).str.replace("€", "", regex=False).str.replace("$", "", regex=False)
        s = s.str.replace(",", ".", regex=False).str.strip()
    return pd.to_numeric(s, errors="coerce")


def parse_csv(raw: bytes) -> pd.DataFrame:
    try:
        df = pd.read_csv(io.BytesIO(raw), nrows=MAX_ROWS)
    except Exception as e:
        raise UploadError(f"Could not read CSV: {e}") from e
    cols = {c.strip().lower(): c for c in df.columns}
    picked: dict[str, str] = {}
    for key, names in ALIASES.items():
        for n in names:
            if n in cols:
                picked[key] = cols[n]
                break
    missing = [{"qty": "quantity"}.get(k, k) for k in ("date", "article", "qty") if k not in picked]
    if missing:
        raise UploadError(f"Missing column(s): {', '.join(missing)}. Need date, article, quantity.")

    out = pd.DataFrame({
        "article": df[picked["article"]].astype(str).str.strip().str.upper(),
        "qty": pd.to_numeric(df[picked["qty"]], errors="coerce"),
    })
    dates = df[picked["date"]].astype(str)
    if "time" in picked:
        out["ts"] = pd.to_datetime(dates + " " + df[picked["time"]].astype(str), errors="coerce", format="mixed")
    else:
        out["ts"] = pd.to_datetime(dates, errors="coerce", format="mixed")
    out["price"] = _parse_price(df[picked["price"]]) if "price" in picked else np.nan
    out = out.dropna(subset=["ts", "qty"])
    out = out[out["qty"] > 0]
    out["date"] = out["ts"].dt.normalize()
    out["hour"] = out["ts"].dt.hour
    out.attrs["has_time"] = "time" in picked
    if out["date"].nunique() < 28:
        raise UploadError(f"Need at least 28 days of sales; got {out['date'].nunique()}.")
    return out


def plan_from_upload(raw: bytes, model: DemandForecaster, cost_ratio: float, waste_penalty: float,
                     max_products: int = 40) -> dict:
    tx = parse_csv(raw)
    daily = daily_sales(tx.assign(ticket_number=0))
    if tx.attrs["has_time"]:
        hourly = tx.groupby(["date", "hour", "article"], as_index=False)["qty"].sum()
        demand = estimate_demand(daily, hourly)
        sold_out_share = float(demand["stockout"].mean())
    else:
        demand = daily.assign(demand=daily["qty"].astype(float), stockout=False)
        sold_out_share = None

    top = demand.groupby("article")["qty"].mean().sort_values(ascending=False)
    top = top[top >= 1].head(max_products).index
    demand = demand[demand["article"].isin(top)]

    target = demand["date"].max() + pd.Timedelta(days=1)
    nxt = pd.DataFrame({"date": target, "article": top, "qty": np.nan, "demand": np.nan})
    frame = build_frame(pd.concat([demand[["date", "article", "qty", "demand"]], nxt]), "demand")
    rows = frame[frame["date"] == target].copy()
    if rows.empty:
        raise UploadError("Not enough recent history to forecast the next day.")

    q = model.predict_quantiles(rows)
    prices = tx.dropna(subset=["price"]).sort_values("ts").groupby("article")["price"].last()
    price = rows["article"].astype(str).map(prices).fillna(1.0).to_numpy()
    cr = critical_ratio(price, price * cost_ratio, price * waste_penalty)
    bake = bake_quantity(q, model.quantiles, cr)
    lv = model.quantiles

    items = []
    for i, art in enumerate(rows["article"].astype(str)):
        items.append({
            "article": art, "price": float(price[i]), "has_price": bool(art in prices.index),
            "low": float(quantile_at(q[i:i + 1], lv, 0.1)[0]), "median": float(quantile_at(q[i:i + 1], lv, 0.5)[0]),
            "high": float(quantile_at(q[i:i + 1], lv, 0.9)[0]), "critical_ratio": float(cr[i]),
            "bake": int(bake[i]), "kg_per_unit": weight_kg(art),
            "last_4_same_weekday": None if np.isnan(rows["dow4"].iat[i]) else float(rows["dow4"].iat[i]),
        })
    items.sort(key=lambda r: -r["median"])
    return {"date": str(target.date()), "days_of_history": int(tx["date"].nunique()),
            "has_time": tx.attrs["has_time"], "sold_out_share": sold_out_share, "items": items}
