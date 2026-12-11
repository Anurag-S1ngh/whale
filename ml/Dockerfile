# Whale API. Build from the repo root:
#   docker build -f ml/Dockerfile -t whale-api .
#   docker run -p 8790:8790 -e WHALE_CORS_ORIGINS=https://your-web-app whale-api
# The dataset is downloaded and the models are trained at build time (~2-3 min).
FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends curl libgomp1 && rm -rf /var/lib/apt/lists/*
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

WORKDIR /app
COPY scripts/get_data.sh scripts/get_data.sh
RUN bash scripts/get_data.sh

COPY ml/pyproject.toml ml/uv.lock ml/.python-version ml/
RUN cd ml && uv sync --frozen --no-dev --no-install-project
COPY ml/src ml/src
RUN cd ml && uv sync --frozen --no-dev && uv run --no-dev python -m whale_ml.backtest --rebuild

WORKDIR /app/ml
EXPOSE 8790
CMD ["uv", "run", "--no-dev", "uvicorn", "whale_ml.api:app", "--host", "0.0.0.0", "--port", "8790"]
