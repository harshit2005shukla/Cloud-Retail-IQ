"""
Unit Tests for Time-Series Feature Engineering
Tests calendar features, lag construction, rolling means, and data leakage safeguards.
"""
import pytest
import pandas as pd
import numpy as np
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "ml")))
from feature_engineering import (
    add_calendar_features,
    add_lag_features,
    add_rolling_features,
    prepare_forecasting_dataset,
)

def test_add_calendar_features():
    dates = pd.date_range("2023-01-01", periods=10, freq="D")
    df = pd.DataFrame({"date": dates, "daily_sales": np.arange(10)})
    result = add_calendar_features(df, "date")

    assert "day_of_week" in result.columns
    assert "is_weekend" in result.columns
    assert "sin_day_of_week" in result.columns
    assert "cos_day_of_week" in result.columns
    assert "is_brazilian_holiday" in result.columns

    # 2023-01-01 is New Year's Day (Ano Novo), statutory holiday in Brazil
    assert result.loc[result["date"] == "2023-01-01", "is_brazilian_holiday"].values[0] == 1

def test_add_lag_features():
    dates = pd.date_range("2023-01-01", periods=15, freq="D")
    df = pd.DataFrame({
        "date": dates,
        "product_category_name": ["tech"] * 15,
        "daily_sales": [10.0 * i for i in range(15)]
    })
    result = add_lag_features(df, target_col="daily_sales", group_col="product_category_name", lags=[1, 7])

    assert "lag_1" in result.columns
    assert "lag_7" in result.columns

    # Check lag 1 on row index 5
    assert result.loc[5, "lag_1"] == result.loc[4, "daily_sales"]
    # Check lag 7 on row index 8
    assert result.loc[8, "lag_7"] == result.loc[1, "daily_sales"]
    # Lag 7 for first 7 rows should be NaN
    assert np.isnan(result.loc[0, "lag_7"])

def test_add_rolling_features_no_lookahead():
    dates = pd.date_range("2023-01-01", periods=15, freq="D")
    df = pd.DataFrame({
        "date": dates,
        "product_category_name": ["home"] * 15,
        "daily_sales": [100.0] * 15
    })
    result = add_rolling_features(df, target_col="daily_sales", group_col="product_category_name", windows=[7])

    assert "rolling_mean_7" in result.columns
    # First row should be NaN because rolling uses closed left (.shift(1)) to prevent leakage
    assert np.isnan(result.loc[0, "rolling_mean_7"])
    # After shift and 100 constant, subsequent values should equal 100.0
    assert result.loc[10, "rolling_mean_7"] == pytest.approx(100.0)

def test_prepare_forecasting_dataset():
    dates = pd.date_range("2023-01-01", periods=45, freq="D")
    df = pd.DataFrame({
        "date": dates,
        "product_category_name": ["fashion"] * 45,
        "daily_sales": [50.0 + i for i in range(45)]
    })
    final_df, feature_cols = prepare_forecasting_dataset(df)

    assert len(final_df) > 0
    assert "lag_30" in feature_cols
    assert "rolling_mean_30" in feature_cols
    assert "momentum_7_30" in feature_cols
    assert not final_df[feature_cols].isnull().any().any()
