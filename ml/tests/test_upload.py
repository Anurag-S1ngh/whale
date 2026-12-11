import numpy as np
import pandas as pd
import pytest

from whale_ml.features import PORTABLE_FEATURES, build_frame
from whale_ml.forecast import DemandForecaster
from whale_ml.upload import UploadError, parse_csv, plan_from_upload


def _csv(rows: list[tuple], header: str) -> bytes:
    return (header + "\n" + "\n".join(",".join(map(str, r)) for r in rows)).encode()


def _daily_rows(days: int = 40, start: str = "2026-01-01") -> list[tuple]:
    rng = np.random.default_rng(0)
    out = []
    for d in pd.date_range(start, periods=days):
        out.append((d.date(), "BREAD", int(rng.poisson(50)), "\"1,50 €\""))
        out.append((d.date(), "TART", int(rng.poisson(8)), "3.20"))
    return out


def test_parse_accepts_aliases_and_euro_prices():
    df = parse_csv(_csv(_daily_rows(), "Day,Product,Qty,Price"))
    assert set(df["article"]) == {"BREAD", "TART"}
    assert df.loc[df["article"] == "BREAD", "price"].iloc[0] == pytest.approx(1.5)
    assert not df.attrs["has_time"]


def test_parse_rejects_missing_columns_and_short_history():
    with pytest.raises(UploadError, match="quantity"):
        parse_csv(b"date,article\n2026-01-01,BREAD")
    with pytest.raises(UploadError, match="28 days"):
        parse_csv(_csv(_daily_rows(days=10), "date,article,quantity,price"))


def test_plan_from_upload_returns_one_row_per_product():
    # Train a tiny portable model on synthetic data so the test needs no dataset download.
    rows = _daily_rows(days=120, start="2025-01-01")
    hist = pd.DataFrame(rows, columns=["date", "article", "qty", "price"]).assign(
        date=lambda d: pd.to_datetime(d["date"]), demand=lambda d: d["qty"].astype(float))
    frame = build_frame(hist, "demand")
    model = DemandForecaster(quantiles=np.array([0.1, 0.5, 0.9]), features=PORTABLE_FEATURES).fit(frame)

    plan = plan_from_upload(_csv(_daily_rows(), "date,article,quantity,unit_price"), model, 0.35, 0.5)
    assert plan["date"] == "2026-02-10"
    names = [i["article"] for i in plan["items"]]
    assert names == ["BREAD", "TART"]
    bread = plan["items"][0]
    assert 30 < bread["median"] < 70 and bread["low"] <= bread["median"] <= bread["high"]
