"""
CloudRetail IQ - Time-Series Feature Engineering Pipeline
Constructs lag features, rolling statistics, calendar encodings,
and Brazilian holiday features for XGBoost demand forecasting.
"""
from typing import List, Tuple
import pandas as pd
import numpy as np

# Brazilian Statutory Holidays (MM-DD)
BRAZILIAN_HOLIDAYS = [
    (1, 1),   # Ano Novo
    (4, 21),  # Tiradentes
    (5, 1),   # Dia do Trabalho
    (9, 7),   # Independencia do Brasil
    (10, 12), # Nossa Senhora Aparecida
    (11, 2),  # Finados
    (11, 15), # Proclamacao da Republica
    (12, 25), # Natal
]

def add_calendar_features(df: pd.DataFrame, date_col: str = "date") -> pd.DataFrame:
    """Extracts cyclic and calendar features from date column."""
    df = df.copy()
    if not np.issubdtype(df[date_col].dtype, np.datetime64):
        df[date_col] = pd.to_datetime(df[date_col])

    df["day_of_week"] = df[date_col].dt.day_of_week if hasattr(df[date_col].dt, "day_of_week") else df[date_col].dt.dayofweek
    df["day_of_month"] = df[date_col].dt.day
    df["day_of_year"] = df[date_col].dt.day_of_year if hasattr(df[date_col].dt, "day_of_year") else df[date_col].dt.dayofyear
    df["week_of_year"] = df[date_col].dt.isocalendar().week.astype(int)
    df["month"] = df[date_col].dt.month
    df["quarter"] = df[date_col].dt.quarter
    df["year"] = df[date_col].dt.year
    df["is_weekend"] = df["day_of_week"].isin([5, 6]).astype(int)

    # Cyclical encoding for day of week & month
    df["sin_day_of_week"] = np.sin(2 * np.pi * df["day_of_week"] / 7.0)
    df["cos_day_of_week"] = np.cos(2 * np.pi * df["day_of_week"] / 7.0)
    df["sin_month"] = np.sin(2 * np.pi * df["month"] / 12.0)
    df["cos_month"] = np.cos(2 * np.pi * df["month"] / 12.0)

    # Brazilian holiday flag
    def is_holiday(dt):
        return int((dt.month, dt.day) in BRAZILIAN_HOLIDAYS)
    df["is_brazilian_holiday"] = df[date_col].apply(is_holiday)

    # Black Friday flag: 4th Friday of November
    def is_black_friday_week(dt):
        return int(dt.month == 11 and 20 <= dt.day <= 30 and dt.weekday() == 4)
    df["is_black_friday"] = df[date_col].apply(is_black_friday_week)

    return df

def add_lag_features(
    df: pd.DataFrame,
    target_col: str = "daily_sales",
    group_col: str = "product_category_name",
    lags: List[int] = [1, 7, 14, 30]
) -> pd.DataFrame:
    """Generates historical lag features per group (e.g. product category)."""
    df = df.copy()
    df = df.sort_values(by=["date"])
    
    for lag in lags:
        if group_col and group_col in df.columns:
            df[f"lag_{lag}"] = df.groupby(group_col)[target_col].shift(lag)
        else:
            df[f"lag_{lag}"] = df[target_col].shift(lag)
    return df

def add_rolling_features(
    df: pd.DataFrame,
    target_col: str = "daily_sales",
    group_col: str = "product_category_name",
    windows: List[int] = [7, 14, 30]
) -> pd.DataFrame:
    """Computes rolling averages and standard deviations using closed='left' to prevent lookahead bias."""
    df = df.copy()
    df = df.sort_values(by=["date"])

    for w in windows:
        if group_col and group_col in df.columns:
            rolling = df.groupby(group_col)[target_col].shift(1).rolling(window=w, min_periods=1)
            df[f"rolling_mean_{w}"] = rolling.mean().reset_index(drop=True)
            df[f"rolling_std_{w}"] = rolling.std().fillna(0).reset_index(drop=True)
        else:
            rolling = df[target_col].shift(1).rolling(window=w, min_periods=1)
            df[f"rolling_mean_{w}"] = rolling.mean()
            df[f"rolling_std_{w}"] = rolling.std().fillna(0)

    # Trend momentum feature: ratio of 7d average to 30d average
    if "rolling_mean_7" in df.columns and "rolling_mean_30" in df.columns:
        df["momentum_7_30"] = np.where(
            df["rolling_mean_30"] > 0,
            df["rolling_mean_7"] / df["rolling_mean_30"],
            1.0
        )
    return df

def prepare_forecasting_dataset(
    daily_sales_df: pd.DataFrame,
    target_col: str = "daily_sales",
    group_col: str = "product_category_name"
) -> Tuple[pd.DataFrame, List[str]]:
    """Builds complete feature matrix ready for XGBoost modeling."""
    df = add_calendar_features(daily_sales_df, date_col="date")
    df = add_lag_features(df, target_col=target_col, group_col=group_col, lags=[1, 7, 14, 30])
    df = add_rolling_features(df, target_col=target_col, group_col=group_col, windows=[7, 14, 30])

    # Drop earliest rows where lag_30 is NaN to maintain training integrity
    df = df.dropna().reset_index(drop=True)

    feature_cols = [
        "day_of_week", "day_of_month", "month", "quarter", "is_weekend",
        "sin_day_of_week", "cos_day_of_week", "sin_month", "cos_month",
        "is_brazilian_holiday", "is_black_friday",
        "lag_1", "lag_7", "lag_14", "lag_30",
        "rolling_mean_7", "rolling_std_7",
        "rolling_mean_14", "rolling_std_14",
        "rolling_mean_30", "rolling_std_30",
        "momentum_7_30"
    ]
    return df, feature_cols
