"""Day-1 gate: does the dataset support the Whale plan? Run: uv run python -m whale_ml.profile_data"""

from __future__ import annotations

from whale_ml.data import daily_sales, load_transactions


def main() -> None:
    tx = load_transactions()
    daily = daily_sales(tx)
    n_days = daily["date"].nunique()
    span = (daily["date"].min().date(), daily["date"].max().date())

    print(f"line items: {len(tx):,}   tickets: {tx['ticket_number'].nunique():,}")
    print(f"open days: {n_days}   span: {span[0]} .. {span[1]}")
    print(f"distinct products: {tx['article'].nunique()}")
    print(f"hours with sales: {sorted(tx['hour'].unique())}")

    closed = daily.groupby("date")["qty"].sum()
    weekday_counts = closed.index.dayofweek.value_counts().sort_index()
    print("open days by weekday (Mon=0):", dict(weekday_counts))

    per = daily.groupby("article").agg(
        total=("qty", "sum"), mean=("qty", "mean"), zero_share=("qty", lambda s: (s == 0).mean())
    )
    per = per.sort_values("total", ascending=False)
    print("\nTop 25 products by units:")
    print(per.head(25).round(2).to_string())

    viable = per[(per["mean"] >= 3) & (per["zero_share"] <= 0.3)]
    print(f"\nproducts with mean >= 3/day and <= 30% zero days: {len(viable)}")
    print(f"share of units covered by them: {viable['total'].sum() / per['total'].sum():.1%}")


if __name__ == "__main__":
    main()
