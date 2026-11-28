"""
CloudRetail IQ - XGBoost Demand Forecasting Training Pipeline
Strict TIME-BASED train/validation split (no random split to prevent future leakage).
Evaluates MAE, RMSE, MAPE, R2 and exports model artifacts + feature importance.
"""
import os
import json
import logging
from datetime import datetime
import pandas as pd
import numpy as np

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

def generate_sample_time_series(start_date="2023-01-01", end_date="2024-02-28") -> pd.DataFrame:
    """Generates synthetic category-level daily sales time series for training."""
    dates = pd.date_range(start=start_date, end=end_date, freq="D")
    categories = ["beleza_saude", "informatica_acessorios", "cama_mesa_banho", "relogios_presentes"]
    
    rows = []
    for cat in categories:
        base = 1200 if cat == "beleza_saude" else (1600 if cat == "informatica_acessorios" else 950)
        for i, dt in enumerate(dates):
            # Day of week seasonality
            dow_boost = 1.3 if dt.dayofweek in [5, 6] else 1.0
            # Holiday / Black Friday bump
            bf_boost = 2.4 if (dt.month == 11 and dt.day in [24, 25, 26]) else 1.0
            xmas_boost = 1.8 if (dt.month == 12 and 15 <= dt.day <= 23) else 1.0
            # General upward trend + noise
            trend = 1.0 + (i / len(dates)) * 0.25
            noise = np.random.normal(0, base * 0.08)
            sales = max(50.0, round((base * dow_boost * bf_boost * xmas_boost * trend) + noise, 2))
            
            rows.append({
                "date": dt,
                "product_category_name": cat,
                "daily_sales": sales,
                "order_count": int(max(1, sales / 130 + np.random.normal(0, 2))),
            })
    return pd.DataFrame(rows)

def train_demand_forecasting(
    data_path: str = None,
    output_model_dir: str = "ml/models",
    test_split_date: str = "2024-01-01"
):
    """Executes time-based model training and artifact generation."""
    from feature_engineering import prepare_forecasting_dataset
    import xgboost as xgb
    from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

    os.makedirs(output_model_dir, exist_ok=True)
    logger.info("Initializing Demand Forecasting Training Pipeline...")

    # Load data or generate realistic series
    if data_path and os.path.exists(data_path):
        df_raw = pd.read_csv(data_path)
        logger.info(f"Loaded {len(df_raw)} records from {data_path}")
    else:
        logger.info("No external data path provided. Generating high-fidelity daily time series...")
        df_raw = generate_sample_time_series()

    # Feature engineering
    df_feat, feature_cols = prepare_forecasting_dataset(
        df_raw,
        target_col="daily_sales",
        group_col="product_category_name"
    )
    logger.info(f"Constructed {len(feature_cols)} time-series features across {len(df_feat)} rows.")

    # TIME-BASED TRAIN / VALIDATION SPLIT (STRICT TEMPORAL CUTOFF)
    # Train on dates before cutoff, test on future unseen dates
    cutoff = pd.to_datetime(test_split_date)
    train_mask = df_feat["date"] < cutoff
    test_mask = df_feat["date"] >= cutoff

    train_df = df_feat[train_mask]
    test_df = df_feat[test_mask]

    X_train = train_df[feature_cols]
    y_train = train_df["daily_sales"]
    X_test = test_df[feature_cols]
    y_test = test_df["daily_sales"]

    logger.info(f"Temporal Split Date: {test_split_date}")
    logger.info(f"Train Set: {len(X_train)} samples ({train_df['date'].min().strftime('%Y-%m-%d')} to {train_df['date'].max().strftime('%Y-%m-%d')})")
    logger.info(f"Test Set:  {len(X_test)} samples ({test_df['date'].min().strftime('%Y-%m-%d')} to {test_df['date'].max().strftime('%Y-%m-%d')})")

    # XGBoost Regressor
    model = xgb.XGBRegressor(
        n_estimators=300,
        learning_rate=0.04,
        max_depth=5,
        subsample=0.85,
        colsample_bytree=0.85,
        random_state=42,
        objective="reg:squarederror",
    )

    model.fit(
        X_train,
        y_train,
        eval_set=[(X_train, y_train), (X_test, y_test)],
        verbose=False,
    )

    # Predictions & Metric calculation
    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    rmse = np.sqrt(mean_squared_error(y_test, preds))
    mape = np.mean(np.abs((y_test - preds) / y_test)) * 100
    r2 = r2_score(y_test, preds)

    logger.info("==========================================")
    logger.info("   XGBoost Time-Series Evaluation Metrics ")
    logger.info("==========================================")
    logger.info(f"MAE:  ${mae:.2f}")
    logger.info(f"RMSE: ${rmse:.2f}")
    logger.info(f"MAPE: {mape:.2f}%")
    logger.info(f"R2:   {r2:.4f}")
    logger.info("==========================================")

    # Feature Importance
    importances = model.feature_importances_
    feat_imp = sorted(
        [{"feature": col, "importance": round(float(imp), 4)} for col, imp in zip(feature_cols, importances)],
        key=lambda x: x["importance"],
        reverse=True
    )

    logger.info("Top 5 Driving Features:")
    for f in feat_imp[:5]:
        logger.info(f" - {f['feature']}: {f['importance']}")

    # Save Model Artifact
    model_artifact_path = os.path.join(output_model_dir, "xgboost_demand_forecast.json")
    model.save_model(model_artifact_path)
    logger.info(f"Model artifact saved to {model_artifact_path}")

    # Save Metadata JSON
    meta = {
        "model_name": "XGBoost_Demand_Forecaster_v2",
        "trained_at": datetime.utcnow().isoformat(),
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "features": feature_cols,
        "metrics": {
            "mae": round(float(mae), 2),
            "rmse": round(float(rmse), 2),
            "mape_pct": round(float(mape), 2),
            "r2_score": round(float(r2), 4),
        },
        "top_features": feat_imp[:8],
    }
    meta_path = os.path.join(output_model_dir, "forecast_model_metadata.json")
    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=2)
    logger.info(f"Model metadata saved to {meta_path}")

    return meta

if __name__ == "__main__":
    train_demand_forecasting()
