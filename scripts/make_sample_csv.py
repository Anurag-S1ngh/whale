"""Write web/public/sample-sales.csv: 8 weeks of SYNTHETIC hourly sales for a made-up bakery.

Used only as an upload example in the app. Not real data. Run: python3 scripts/make_sample_csv.py
"""

import csv
import math
import random
from datetime import date, timedelta
from pathlib import Path

random.seed(42)
OUT = Path(__file__).resolve().parents[1] / "web" / "public" / "sample-sales.csv"

# product: (price, mean per day, share of sales before noon)
PRODUCTS = {
    "BAGUETTE": (1.10, 140, 0.55),
    "CROISSANT": (1.25, 55, 0.80),
    "PAIN AU CHOCOLAT": (1.35, 45, 0.80),
    "SOURDOUGH LOAF": (4.20, 22, 0.45),
    "CINNAMON ROLL": (2.60, 18, 0.60),
    "QUICHE SLICE": (4.50, 14, 0.30),
}
WEEKDAY = [0.9, 0.85, 0.9, 0.95, 1.1, 1.35, 1.2]  # Mon..Sun
HOURS = list(range(7, 19))


def poisson(lam: float) -> int:
    # Knuth for small lam, normal approximation for large.
    if lam > 40:
        return max(0, round(random.gauss(lam, math.sqrt(lam))))
    l, k, p = math.exp(-lam), 0, 1.0
    while p > l:
        k += 1
        p *= random.random()
    return k - 1


def main() -> None:
    start = date(2026, 10, 5)
    rows = []
    for d in range(56):
        day = start + timedelta(days=d)
        mult = WEEKDAY[day.weekday()] * random.uniform(0.85, 1.15)
        for name, (price, mean, morning) in PRODUCTS.items():
            for h in HOURS:
                w = morning / 5 if h < 12 else (1 - morning) / 7
                q = poisson(mean * mult * w)
                if q:
                    rows.append([day.isoformat(), f"{h:02d}:30", name, q, f"{price:.2f}"])
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["date", "time", "article", "quantity", "unit_price"])
        w.writerows(rows)
    print(f"wrote {OUT} ({len(rows)} rows)")


if __name__ == "__main__":
    main()
