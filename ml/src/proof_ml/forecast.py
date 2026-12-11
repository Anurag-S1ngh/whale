"""Global LightGBM models: one per quantile (the demand range) plus a point model (the plain forecast)."""

from __future__ import annotations

import lightgbm as lgb
import numpy as np
import pandas as pd

from proof_ml.features import FEATURES

QUANTILES = np.round(np.arange(0.05, 0.951, 0.05), 2)
PARAMS = {"n_estimators": 400, "learning_rate": 0.03, "num_leaves": 31, "min_child_samples": 30,
          "subsample": 0.8, "subsample_freq": 1, "colsample_bytree": 0.8, "verbose": -1, "random_state": 7}


class DemandForecaster:
    def __init__(self, quantiles: np.ndarray = QUANTILES, features: list[str] | None = None) -> None:
        self.quantiles = quantiles
        self.features = list(features or FEATURES)
        self.q_models: list[lgb.LGBMRegressor] = []
        self.point_model: lgb.LGBMRegressor | None = None
        self.categories: pd.Index | None = None

    def _X(self, frame: pd.DataFrame) -> pd.DataFrame:
        X = frame[self.features].copy()
        if "article" in X:
            # Products the model never saw become NaN; the scale-free features still carry the forecast.
            X["article"] = pd.Categorical(X["article"].astype(str), categories=self.categories)
        return X

    def fit(self, frame: pd.DataFrame) -> DemandForecaster:
        self.categories = pd.Index(sorted(frame["article"].astype(str).unique()))
        X, y = self._X(frame), frame["target"]
        self.q_models = [lgb.LGBMRegressor(objective="quantile", alpha=float(q), **PARAMS).fit(X, y)
                         for q in self.quantiles]
        self.point_model = lgb.LGBMRegressor(objective="regression", **PARAMS).fit(X, y)
        return self

    def predict_quantiles(self, frame: pd.DataFrame) -> np.ndarray:
        """(n_rows, n_quantiles) demand in units. Sorted per row so quantiles never cross."""
        X = self._X(frame)
        raw = np.column_stack([m.predict(X) for m in self.q_models])
        raw = np.sort(np.clip(raw, 0, None), axis=1)
        return raw * frame["scale"].to_numpy()[:, None]

    def predict_point(self, frame: pd.DataFrame) -> np.ndarray:
        assert self.point_model is not None
        return np.clip(self.point_model.predict(self._X(frame)), 0, None) * frame["scale"].to_numpy()
