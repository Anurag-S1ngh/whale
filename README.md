# Proof — bake to demand, not to habit

Arbiter Hacks V1 · Theme Track: Rethinking Waste. Plan: [docs/ideas/proof.md](docs/ideas/proof.md)

Proof tells a bakery how much of each item to bake. It forecasts a *range* of demand per product, then picks the
quantity that maximizes expected profit by weighing the cost of a wasted item against a lost sale (newsvendor model).
Every claim is replayed against ~21 months of real sales from a French bakery.

## Results so far (replay, Apr–Sep 2022, 180 open days, 28 products)

| Policy | Waste (kg) | Stockout rate | Profit |
|---|---|---|---|
| Baker's habit (same weekday, last 4 weeks, +15%) | 7,148 | 31.9% | €73.5k |
| Plain forecast (LightGBM mean) | 3,705 | 37.6% | €83.2k |
| **Proof** (quantile forecast + newsvendor) | **4,153** | **32.2%** | **€84.9k** |

Proof cuts waste **42% vs. habit at the same stockout rate** (~100 kg / ~460 items per week) and adds ~€377/week profit.
Assumptions: variable cost = 35% of price, unit weights are estimates (`ml/src/proof_ml/products.py`),
demand on sold-out days is estimated (`ml/src/proof_ml/censoring.py`).

## Run it

```bash
./scripts/get_data.sh          # downloads the dataset (not committed)
cd ml
uv run python -m proof_ml.profile_data   # dataset checks
uv run python -m proof_ml.backtest       # replay -> ml/artifacts/backtest.json
uv run pytest -q
```

## Layout

- `ml/src/proof_ml/data.py` — load and clean transactions, daily and hourly totals
- `censoring.py` — detect sold-out days (Poisson test on the silent hours) and estimate true demand
- `features.py` — scale-free features so one global model serves every product
- `forecast.py` — LightGBM quantile models (5th..95th percentile) + a point model
- `newsvendor.py` — critical ratio and bake quantity
- `backtest.py` — replay habit vs. plain vs. Proof

## Data

[French bakery daily sales](https://www.kaggle.com/datasets/matthieugimbert/french-bakery-daily-sales) by Matthieu Gimbert,
2021-01-02 to 2022-09-30, 234k line items. Data © original authors; downloaded at setup, not redistributed here.
