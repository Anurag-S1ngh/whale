# Whale: bake to demand, not to habit

Arbiter Hacks V1 · **Theme Track: Rethinking Waste**

Small bakeries bin unsold bread every evening because they bake from habit: last few weeks plus a safety
margin, all at opening. Whale tells the baker how much of each item to bake, and when to bake more:

1. **Correct for sell-outs.** Sales records stop when the shelf is empty, so raw sales understate demand. Whale
   detects sell-outs from the time of each product's last sale and estimates the missing demand.
2. **Forecast a range.** One LightGBM model per quantile predicts the full spread of tomorrow's demand for every
   product.
3. **Pick the amount that pays.** The newsvendor rule weighs a leftover (bake cost + waste penalty) against a
   missed sale (lost margin) and picks the matching point in the range.
4. **Bake in waves.** It bakes for the morning at opening, then re-checks at 11:00 and 14:00 against how the day is
   actually going.

## Results

Replayed on 180 days of real sales the model never saw (Apr–Sep 2022, 27 products, one French bakery):

| | Waste | Demand met | Missed sales | Profit |
|---|---|---|---|---|
| Baker's habit (same weekday, last 4 weeks, +15%) | 6.7 t | 85.0% | 16,357 | €71.7k |
| **Whale** | **3.4 t (−49%)** | **90.5%** | **10,353 (−37%)** | **€85.0k** |

That's **~126 kg (635 items) of food and ~164 kg CO₂e saved per week** for one shop, plus about €510 a week.
Whale wins on waste, demand met and profit for every combination of bake cost (25–45% of price) and habit buffer
(0–25%) we tried. Full evidence, including the honest trade-offs, is on the app's **Impact** and **Method** pages.

## Run it

Requires Python 3.12 with [uv](https://docs.astral.sh/uv/), Node 20+ and pnpm.

```bash
./scripts/get_data.sh                       # download the dataset (not committed)

cd ml
uv sync
uv run python -m proof_ml.backtest --rebuild   # train + replay (~2 min) -> ml/artifacts/backtest.json
uv run uvicorn proof_ml.api:app --port 8790    # API

cd ../web
pnpm install
pnpm sync-data                              # copy backtest.json into the app
pnpm dev                                    # http://localhost:3000
```

Set `NEXT_PUBLIC_API_URL` if the API isn't on `http://localhost:8790`. Set `PROOF_CORS_ORIGINS` on the API for
the web app's origin. `ml/Dockerfile` builds the API with data and models baked in (untested; see Known gaps).

Tests and checks:

```bash
cd ml && uv run pytest -q && uv run ruff check src tests
cd web && pnpm lint && pnpm typecheck && pnpm build
```

## The app

| Page | What it shows |
|---|---|
| **Today** | Replays a real day hour by hour: the opening bake, the 11:00 and 14:00 top-ups, what sold, what's on the shelf, and the end-of-day bin vs. the habit. Select a product to see *why*: its demand range, the cost trade-off, and an hourly chart. Sliders change the economics live. |
| **Impact** | Every policy on the same 180 days, waste vs. service curves, week-by-week waste, sensitivity grid, forecast calibration, per-product results. |
| **Your bakery** | Upload a sales CSV (date, article, quantity, optional time and price; 4+ weeks) and get tomorrow's bake sheet. Uses a portable model with no calendar or product features, so it transfers to other shops. |
| **Method** | Assumptions, the pilot we'd run to measure impact in a real shop, and limits. |

## Layout

```
ml/src/proof_ml/
  data.py        load + clean transactions, daily and hourly totals
  censoring.py   sell-out detection (Poisson test on the silent hours) and demand estimate
  features.py    scale-free features (full and portable sets)
  forecast.py    LightGBM quantile models + point model
  newsvendor.py  critical ratio, quantile interpolation, bake quantity
  policies.py    hour-by-hour simulation: static bakes and wave re-planning
  pipeline.py    builds and caches everything (train before 2022-04-01, test after)
  backtest.py    replay, frontier, sensitivity, calibration -> artifacts/backtest.json
  upload.py      plan from any bakery's CSV
  api.py         FastAPI
web/             Next.js 16 app (Today, Impact, Your bakery, Method)
docs/            idea one-pager and Devpost submission draft
```

## Data

[French bakery daily sales](https://www.kaggle.com/datasets/matthieugimbert/french-bakery-daily-sales) by
Matthieu Gimbert: 234,005 line items, 2 Jan 2021 to 30 Sep 2022. Data © original authors. It's downloaded at
setup, not redistributed here. `web/public/sample-sales.csv` is **synthetic** (`scripts/make_sample_csv.py`).

## Known gaps

- The dataset has no waste records, so waste is simulated against estimated demand. The habit is modelled, not
  this baker's real behaviour.
- Unit weights and the bake-cost ratio are assumptions (editable). CO₂e uses 1.3 kg per kg of bread.
- `ml/Dockerfile` hasn't been build-tested.
