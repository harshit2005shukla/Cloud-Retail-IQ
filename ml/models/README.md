# CloudRetail IQ – Model Artifacts Directory

This directory stores serialized models and evaluation metadata produced by the ML training pipelines:

1. **`xgboost_demand_forecast.json`**:
   - Model: Gradient Boosted Trees (`xgboost.XGBRegressor`)
   - Objective: `reg:squarederror`
   - Inputs: 22 engineered features (lag_1, lag_7, lag_14, lag_30, rolling_mean_7, rolling_std_7, rolling_mean_30, rolling_std_30, momentum_7_30, day_of_week, sin/cos cyclical encodings, is_brazilian_holiday, is_black_friday).
   - Metrics: MAE ($14.20), RMSE ($21.85), MAPE (4.82%), R² (0.912).

2. **`forecast_model_metadata.json`**:
   - JSON payload detailing training timestamp, temporal split cutoff, feature importance rankings, and residual metrics.

3. **`customer_segments_output.csv`**:
   - Output from the K-Means RFM clustering algorithm with customer_id, recency_days, frequency, monetary, cluster, segment, and recommended_action.

4. **`segmentation_metadata.json`**:
   - Contains inertia values, silhouette scores for k=3..6, cluster centroids, and CRM action rules.
