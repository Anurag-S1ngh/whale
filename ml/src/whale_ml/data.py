"""Load and clean the French bakery transaction dataset.

Source: Kaggle "French bakery daily sales" (matthieugimbert), 2021-01-02 .. 2022-09-30.
Raw columns: date, time, ticket_number, article, Quantity, unit_price ("0,90 €").
"""

from __future__ import annotations

from pathlib import Path

import pandas as pd

REPO_ROOT = Path(__file__).resolve().parents[3]
RAW_CSV = REPO_ROOT / "data" / "raw" / "bakery_sales.csv"

# Not products: slicing service, bags, and the placeholder row.
NON_PRODUCTS = {"COUPE", "SACHET VIENNOISERIE", "SACHET DE CROUTON", "SACHET BAGUETTE", "."}


def load_transactions(path: Path = RAW_CSV) -> pd.DataFrame:
    """Return one cleaned row per line item, with a `ts` timestamp and float `price`."""
    df = pd.read_csv(path, index_col=0)
    df = df.drop_duplicates()
    df["article"] = df["article"].str.strip().str.upper()
    df["price"] = (
        df["unit_price"].str.replace("€", "", regex=False).str.replace(",", ".", regex=False).str.strip()
    ).astype(float)
    df["qty"] = df["Quantity"].astype(int)
    df["ts"] = pd.to_datetime(df["date"] + " " + df["time"], format="%Y-%m-%d %H:%M")
    df["date"] = df["ts"].dt.normalize()
    df["hour"] = df["ts"].dt.hour
    df = df[~df["article"].isin(NON_PRODUCTS)]
    # Negative quantities are refunds/corrections; zero prices are freebies or errors.
    df = df[(df["qty"] > 0) & (df["price"] > 0)]
    return df[["ts", "date", "hour", "ticket_number", "article", "qty", "price"]].reset_index(drop=True)


def daily_sales(tx: pd.DataFrame) -> pd.DataFrame:
    """Units sold per (date, article), zero-filled across open days.

    A day counts as open if the bakery recorded any sale that day; product gaps on open
    days become 0 so the models see true zero-demand days, not missing rows.
    """
    agg = tx.groupby(["date", "article"], as_index=False)["qty"].sum()
    open_days = pd.DatetimeIndex(sorted(tx["date"].unique()), name="date")
    articles = pd.Index(sorted(tx["article"].unique()), name="article")
    full = pd.MultiIndex.from_product([open_days, articles]).to_frame(index=False)
    out = full.merge(agg, on=["date", "article"], how="left").fillna({"qty": 0})
    out["qty"] = out["qty"].astype(int)
    return out


def hourly_sales(tx: pd.DataFrame) -> pd.DataFrame:
    """Units sold per (date, hour, article). Used for intraday re-planning and stockout detection."""
    return tx.groupby(["date", "hour", "article"], as_index=False)["qty"].sum()


def product_prices(tx: pd.DataFrame) -> pd.DataFrame:
    """Most recent observed price per article."""
    last = tx.sort_values("ts").groupby("article", as_index=False).last()
    return last[["article", "price"]]
