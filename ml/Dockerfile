# Whale API. Self-contained: build from the ml/ directory.
#   docker build -t whale-api ml
#   docker run -p 8790:8790 -e WHALE_CORS_ORIGINS=https://your-web-app whale-api
# The dataset is downloaded and the models are trained at build time (~2-3 min).
# The server listens on $PORT if the host sets it, otherwise 8790.
FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends curl libgomp1 && rm -rf /var/lib/apt/lists/*
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

# Layout mirrors the repo (/app/ml, /app/data/raw) because the code finds the data relative to itself.
WORKDIR /app/ml
RUN mkdir -p /app/data/raw && curl -sSfL -o /app/data/raw/bakery_sales.csv \
    "https://raw.githubusercontent.com/ibaburbek/bakery_sales_pbi/main/Bakery%20sales.csv"

COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --frozen --no-dev --no-install-project
COPY src ./src
RUN uv sync --frozen --no-dev && uv run --no-dev python -m whale_ml.backtest --rebuild

ENV PORT=8790
EXPOSE 8790
# Run straight from the built environment (no re-sync at startup).
CMD ["sh", "-c", "/app/ml/.venv/bin/uvicorn whale_ml.api:app --host 0.0.0.0 --port ${PORT}"]
