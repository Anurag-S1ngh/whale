"""HTTP API for the Whale web app.

Run: uv run uvicorn whale_ml.api:app --reload --port 8790
"""

from __future__ import annotations

import json
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from functools import lru_cache
from typing import Annotated

import numpy as np
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from whale_ml.backtest import HABIT_BUFFER
from whale_ml.censoring import HOURS
from whale_ml.newsvendor import bake_quantity, critical_ratio, quantile_at
from whale_ml.pipeline import ARTIFACTS, Replay, load
from whale_ml.policies import CHECKS, habit_bake, simulate_replan, simulate_static
from whale_ml.products import DEFAULT_COST_RATIO, DEFAULT_WASTE_PENALTY
from whale_ml.upload import UploadError, plan_from_upload

MAX_UPLOAD_BYTES = 20 * 1024 * 1024

@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    replay()  # load the model and replay data once, before the first request
    yield


app = FastAPI(title="Whale API", version="1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("WHALE_CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@lru_cache(maxsize=1)
def replay() -> Replay:
    return load()


@lru_cache(maxsize=1)
def impact() -> dict:
    path = ARTIFACTS / "backtest.json"
    if not path.exists():
        raise HTTPException(503, "Run `python -m whale_ml.backtest` first.")
    return json.loads(path.read_text())


@app.get("/")
def root() -> dict:
    """Hosts health-check the root path."""
    return {"service": "whale-api", "ok": True, "docs": "/docs"}


@app.get("/api/health")
def health() -> dict:
    return {"ok": True}


@app.get("/api/days")
def days() -> dict:
    r = replay().rows
    d = r.groupby("date").agg(short=("short", "first"), demand=("value", "sum")).reset_index()
    return {"days": [{"date": str(x.date()), "weekday": x.strftime("%A"), "short": bool(s), "demand": float(v)}
                     for x, s, v in zip(d["date"], d["short"], d["demand"])]}


@app.get("/api/impact")
def get_impact() -> dict:
    return impact()


def _params(cost_ratio: float, waste_penalty: float) -> None:
    if not 0.05 <= cost_ratio <= 0.9:
        raise HTTPException(422, "cost_ratio must be between 0.05 and 0.9")
    if not 0 <= waste_penalty <= 3:
        raise HTTPException(422, "waste_penalty must be between 0 and 3")


@app.get("/api/day/{date}")
def day(date: str, cost_ratio: float = Query(DEFAULT_COST_RATIO), waste_penalty: float = Query(DEFAULT_WASTE_PENALTY)) -> dict:
    """Everything for one replayed day: the plan, why, and how it played out hour by hour."""
    _params(cost_ratio, waste_penalty)
    rp = replay()
    mask = (rp.rows["date"].dt.strftime("%Y-%m-%d") == date).to_numpy()
    if not mask.any():
        raise HTTPException(404, f"No replay data for {date}. Use a date from /api/days.")
    r = rp.rows[mask]
    q, hourly, share = rp.q_preds[mask], rp.hourly[mask], rp.share[mask]
    price, kg = r["price"].to_numpy(), r["kg"].to_numpy()
    cost = price * cost_ratio
    cr = critical_ratio(price, cost, price * waste_penalty)
    close = r["close_hour"].to_numpy()

    habit = simulate_static(habit_bake(r["habit_base"].to_numpy(), HABIT_BUFFER), hourly)
    full = bake_quantity(q, rp.levels, cr)
    whale = simulate_replan(q, rp.levels, cr, hourly, share, close)

    items = []
    for i in range(len(r)):
        items.append({
            "article": r["article"].iat[i],
            "price": float(price[i]), "cost": float(cost[i]), "kg_per_unit": float(kg[i]),
            "critical_ratio": float(cr[i]),
            "forecast": {"levels": rp.levels.tolist(), "values": np.round(q[i], 2).tolist(),
                         "low": float(quantile_at(q[i:i + 1], rp.levels, 0.1)[0]),
                         "median": float(quantile_at(q[i:i + 1], rp.levels, 0.5)[0]),
                         "high": float(quantile_at(q[i:i + 1], rp.levels, 0.9)[0])},
            "habit_base": float(np.nan_to_num(r["habit_base"].iat[i])),
            "full_day_bake": int(full[i]),
            "actual_demand": float(hourly[i].sum()),
            "recorded_sales": float(r["qty"].iat[i]),
            "sold_out_in_data": bool(r["stockout"].iat[i]),
            "typical_share": np.round(share[i], 4).tolist(),
            "hourly_demand": np.round(hourly[i], 2).tolist(),
            "whale": {"bakes": whale.bakes[i].tolist(), "sold": np.round(whale.sold[i], 2).tolist(),
                      "stock": np.round(whale.stock_end[i], 2).tolist(),
                      "waste": float(whale.waste[i]), "lost": float(whale.lost[i])},
            "habit": {"bake": float(habit.baked[i]), "stock": np.round(habit.stock_end[i], 2).tolist(),
                      "waste": float(habit.waste[i]), "lost": float(habit.lost[i])},
        })
    items.sort(key=lambda x: -x["forecast"]["median"])

    def tot(sim, k: str) -> float:
        return float((getattr(sim, k) * kg).sum())

    return {
        "date": date, "weekday": r["date"].iat[0].strftime("%A"), "short_day": bool(r["short"].iat[0]),
        "close_hour": int(close.max()), "hours": HOURS.tolist(), "checks": list(CHECKS),
        "params": {"cost_ratio": cost_ratio, "waste_penalty": waste_penalty},
        "totals": {
            "whale": {"waste_kg": tot(whale, "waste"), "lost_units": float(whale.lost.sum()),
                      "waste_units": float(whale.waste.sum()), "baked": float(whale.baked.sum())},
            "habit": {"waste_kg": tot(habit, "waste"), "lost_units": float(habit.lost.sum()),
                      "waste_units": float(habit.waste.sum()), "baked": float(habit.baked.sum())},
        },
        "items": items,
    }


@app.post("/api/upload")
async def upload(file: Annotated[UploadFile, File()], cost_ratio: float = Query(DEFAULT_COST_RATIO),
                 waste_penalty: float = Query(DEFAULT_WASTE_PENALTY)) -> dict:
    _params(cost_ratio, waste_penalty)
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "File too large (max 20 MB).")
    try:
        return plan_from_upload(raw, replay().portable, cost_ratio, waste_penalty)
    except UploadError as e:
        raise HTTPException(400, str(e)) from e
