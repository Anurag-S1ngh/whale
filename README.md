# Whale: bake to demand, not to habit

**Arbiter Hacks V1 · Theme Track: Rethinking Waste**

Small bakeries throw away unsold bread every evening because they bake from habit: last few weeks plus a safety
margin, all at opening. Whale tells the baker how much of each item to bake, and when to bake more. Replayed on six
months of a real bakery's sales, it **halves waste while turning fewer customers away**.

![Whale home page](docs/images/home.jpg)

**Live demo:** [whale.deployxa.online](https://whale.deployxa.online) · **API:** [whale-api.deployxa.online](https://whale-api.deployxa.online/docs) · **Video:** _add link after recording_

## Results

Replayed on 180 days of real sales the model never saw (Apr–Sep 2022, 27 products, one French bakery):

| | Waste | Demand met | Missed sales | Profit |
|---|---|---|---|---|
| Baker's habit (same weekday, last 4 weeks, +15%) | 6.8 t | 84.9% | 16,638 | €72.1k |
| **Whale** | **3.4 t (−50%)** | **90.4%** | **10,550 (−37%)** | **€85.8k** |

That's **~130 kg (650 items) of food and ~170 kg CO₂e saved per week** for one shop, plus about €524 a week.

**Checks that we aren't fooling ourselves**

- **No leakage.** The model, and the sell-out correction it learns from, only use days before 1 Apr 2022.
- **Scored on recorded sales only**, with no sell-out correction at all: waste still falls 7.4 t → 4.3 t (−42%),
  demand met rises 87.6% → 91.5%, and profit is higher.
- **Assumptions varied.** Whale wins on waste, demand met and profit for every bake cost (25–45% of price), habit
  buffer (0–25%) and waste penalty (0–100% of price) we tried.
- **Day by day.** Whale wastes less than the habit on 68% of days. The gains are averages, not every-day wins.

![Every policy on the same days](docs/images/impact.jpg)

## How it works

1. **Correct for sell-outs.** Sales records stop when the shelf is empty, so raw sales understate demand. Whale
   flags a sell-out when, at the product's normal pace, at least 3 more sales were expected after its last one
   (a 5% chance of silence by luck), then estimates the missing demand.
2. **Forecast a range.** LightGBM quantile models (5th–95th percentile) on scale-free features, so one model serves
   every product. Calibrated on the test period: the median covers 51.6% of days (raw-sales model: 45.0%).
3. **Pick the amount that pays.** The newsvendor rule weighs a leftover (bake cost + waste penalty) against a
   missed sale (lost margin): bake to the demand quantile at `CR = (price − cost) / (price + penalty)`.
4. **Bake in waves.** Bake for the morning at opening, then re-check at 11:00 and 14:00 against how the day is
   actually going, and top up only where it's running hot.

![Replaying a real day at the 11:00 check](docs/images/today.jpg)

## The app

| Page | What it shows |
|---|---|
| **Today** | A real day replayed hour by hour: opening bake, 11:00 and 14:00 top-ups, shelf stock, the end-of-day bin vs. the habit, and *why* for each product. Sliders change the economics live. |
| **Impact** | Every policy on the same 180 days, waste-vs-service curves, week-by-week waste, sensitivity grids, the recorded-sales check, forecast calibration, per-product results. |
| **Your bakery** | Upload a till export (date, article, quantity, optional time and price; 4+ weeks) and get a printable bake sheet for tomorrow. Uses a portable model with no calendar or product features, so it transfers to other shops. |
| **Method** | Assumptions, the 4-week pilot we'd run to measure impact in a real shop, and limits. |

![Waste vs. demand met at every setting](docs/images/impact-frontier.jpg)

## Architecture

```
 till CSV / Kaggle data
          │
          ▼
 ml/ (Python 3.12, uv)                         web/ (Next.js 16, React 19, Tailwind 4)
 ├─ data.py        clean transactions          ├─ /          landing + results
 ├─ censoring.py   sell-out detection          ├─ /today     replay a day ── GET /api/day/{date}
 ├─ features.py    scale-free features         ├─ /impact    evidence (static, from backtest.json)
 ├─ forecast.py    LightGBM quantiles          ├─ /upload    your bakery ── POST /api/upload
 ├─ newsvendor.py  bake quantity               └─ /method    assumptions and limits
 ├─ policies.py    hour-by-hour simulation
 ├─ backtest.py    replay + checks ──► backtest.json ──► web/src/data/
 └─ api.py         FastAPI
```

## Run it locally

Requires Python 3.12 with [uv](https://docs.astral.sh/uv/), Node 20+ and pnpm.

```bash
./scripts/get_data.sh                          # download the dataset (not committed)

cd ml
uv sync
uv run python -m whale_ml.backtest --rebuild   # train + replay (~2 min) -> ml/artifacts/backtest.json
uv run uvicorn whale_ml.api:app --port 8790    # API

cd ../web
pnpm install
pnpm sync-data                                 # copy backtest.json into the app
pnpm dev                                       # http://localhost:3000
```

Both apps are deployed on [Deployxa](https://deployxa.com): `cd ml && deployxa deploy` for the API (Dockerfile)
and `cd web && deployxa deploy` for the website (Next.js preset).

Tests and checks (also run in CI on every push):

```bash
cd ml && uv run ruff check src tests && uv run pytest -q
cd web && pnpm lint && pnpm typecheck && pnpm build
```

## Deploy

- **Web:** any Next.js host. Production builds call `https://whale-api.deployxa.online` by default; set
  `NEXT_PUBLIC_API_URL` at build time to point elsewhere (see `web/.env.example`).
- **API:** `docker build -t whale-api ml` (the `ml/` folder is self-contained). The image downloads the data and
  trains the models at build time (~2–3 min), then serves on `$PORT` (default 8790) using about 200 MB of memory.
  Set `WHALE_CORS_ORIGINS` to the web app's origin. CI builds and smoke-tests this image on every push.

## Data

[French bakery daily sales](https://www.kaggle.com/datasets/matthieugimbert/french-bakery-daily-sales) by
Matthieu Gimbert: 234,005 line items, 2 Jan 2021 to 30 Sep 2022. Data © original authors; it's downloaded at setup,
not redistributed here. `web/public/sample-sales.csv` is **synthetic** (`scripts/make_sample_csv.py`).

## Limits

- The dataset has no waste records, so waste is simulated against estimated demand, and the habit is a model of a
  baker, not this baker's records. A real pilot (see the Method page) is the next step.
- One bakery in one town. The upload model has only been checked on synthetic data.
- Unit weights and the bake-cost ratio are assumptions (editable in the app). CO₂e uses 1.3 kg per kg of bread.
- Re-planning assumes a small top-up batch can be baked within the hour, which suits pastries and par-baked bread
  better than long-fermented loaves.

## License

[MIT](LICENSE)
