#!/usr/bin/env bash
# Download the French bakery daily sales dataset (Kaggle: matthieugimbert/french-bakery-daily-sales)
# via a public GitHub mirror. Not committed to this repo; the data belongs to its original authors.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data/raw
curl -sSfL -o data/raw/bakery_sales.csv \
  "https://raw.githubusercontent.com/ibaburbek/bakery_sales_pbi/main/Bakery%20sales.csv"
lines=$(wc -l < data/raw/bakery_sales.csv | tr -d ' ')
echo "data/raw/bakery_sales.csv: $lines lines (expected 234006)"
