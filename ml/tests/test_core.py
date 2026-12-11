import numpy as np
import pandas as pd

from whale_ml.censoring import HOURS, estimate_demand
from whale_ml.newsvendor import bake_quantity, critical_ratio, quantile_at
from whale_ml.policies import metrics, simulate_replan, simulate_static


def test_critical_ratio_matches_margin():
    # Croissant: price 1.20, cost 0.42 -> CR = 0.78 / 1.20 = 0.65
    assert np.isclose(critical_ratio(1.20, 0.42), 0.65)
    # Penalizing waste lowers the ratio, so we bake less.
    assert critical_ratio(1.20, 0.42, waste_penalty=0.3) < 0.65


def test_bake_quantity_interpolates_quantile_curve():
    levels = np.array([0.1, 0.5, 0.9])
    preds = np.array([[10.0, 20.0, 30.0]])
    assert bake_quantity(preds, levels, 0.5)[0] == 20
    assert bake_quantity(preds, levels, 0.7)[0] == 25
    assert bake_quantity(preds, levels, 0.99)[0] == 30  # clipped to the curve
    # Per-row levels
    two = np.array([[10.0, 20.0, 30.0], [0.0, 10.0, 20.0]])
    assert np.allclose(quantile_at(two, levels, np.array([0.1, 0.9])), [10, 20])


def test_static_simulation_accounts_waste_and_lost_sales():
    hourly = np.zeros((2, len(HOURS)))
    hourly[0, 0], hourly[0, 5] = 4, 4  # demand 8
    hourly[1, 0], hourly[1, 5] = 3, 4  # demand 7
    r = simulate_static(np.array([10.0, 5.0]), hourly)
    m = metrics(r, price=np.array([1.0, 1.0]), cost=np.array([0.4, 0.4]), kg=np.array([0.1, 0.1]))
    assert m["waste_units"] == 2 and m["lost_sales_units"] == 2
    assert np.isclose(m["profit_eur"], 13 * 1.0 - 15 * 0.4)


def test_replan_bakes_more_when_day_runs_hot():
    """Forecast says ~20, but by 11:00 the day is running at double pace: re-plan tops up."""
    n, H = 1, len(HOURS)
    share = np.clip((HOURS - 6) / 12, 0, 1)[None, :]  # even sales 7..18
    levels = np.round(np.arange(0.05, 0.951, 0.05), 2)
    q = np.linspace(14, 26, len(levels))[None, :]
    hot = np.zeros((n, H))
    hot[0, :12] = 40 / 12  # real demand 40, evenly spread
    r = simulate_replan(q, levels, np.array([0.65]), hot, share, close_hour=np.array([18]))
    assert r.bakes[0, 0] < 20  # first wave only covers the morning
    assert r.bakes[0, 4:].sum() > 0  # topped up at 11:00 and/or 14:00
    assert r.baked[0] > 26  # ended up beyond anything the morning forecast allowed
    static = simulate_static(np.array([20.0]), hot)
    assert r.lost[0] < static.lost[0]


def _hourly(rows):
    return pd.DataFrame(rows, columns=["date", "hour", "article", "qty"]).assign(date=lambda d: pd.to_datetime(d["date"]))


def test_censoring_flags_busy_item_that_went_silent_but_not_slow_item():
    rows = []
    for day in pd.date_range("2022-01-01", periods=20):
        rows += [(day, h, "CROISSANT", 2) for h in range(7, 20)]
        rows += [(day, h, "BREAD", 1) for h in range(7, 20)]
    test_day = pd.Timestamp("2022-01-21")
    rows += [(test_day, h, "CROISSANT", 2) for h in range(7, 11)]  # sold out at 10:xx
    rows += [(test_day, h, "BREAD", 1) for h in range(7, 20)]  # shop stayed open
    hourly = _hourly(rows)
    daily = hourly.groupby(["date", "article"], as_index=False)["qty"].sum()

    out = estimate_demand(daily, hourly).set_index(["date", "article"])
    flagged = out.loc[(test_day, "CROISSANT")]
    assert flagged["stockout"]
    assert flagged["demand"] > flagged["qty"]
    assert not out.loc[(test_day, "BREAD")]["stockout"]


def test_root_route_answers_health_checks():
    """Hosting platforms probe GET /; it must return 200 without loading the replay data."""
    from fastapi.routing import APIRoute

    from whale_ml.api import app, root

    assert any(isinstance(r, APIRoute) and r.path == "/" for r in app.routes)
    assert root()["ok"] is True
