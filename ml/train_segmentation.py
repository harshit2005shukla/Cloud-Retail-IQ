"""
CloudRetail IQ - Customer Segmentation Pipeline (RFM + K-Means)
Computes Recency, Frequency, Monetary metrics, determines optimal k
using Elbow & Silhouette scoring, applies K-Means, and maps clusters
to actionable CRM segments: Champions, Loyal, At-Risk, Lost.
"""
import os
import json
import logging
import pandas as pd
import numpy as np

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

def generate_sample_rfm_data(n_customers: int = 1200) -> pd.DataFrame:
    """Generates synthetic RFM customer distributions matching Brazilian e-commerce behavior."""
    np.random.seed(42)
    customer_ids = [f"c_{i:05d}" for i in range(1, n_customers + 1)]
    
    # 4 behavioral archetypes:
    # 1. Champions (15%): Low recency, high frequency, high monetary
    # 2. Loyal (35%): Moderate recency, moderate-high frequency, good monetary
    # 3. At-Risk (25%): High recency (haven't bought recently), moderate frequency
    # 4. Lost (25%): High recency, low frequency, low monetary
    
    records = []
    for c_id in customer_ids:
        p = np.random.rand()
        if p < 0.15:  # Champion
            r = int(np.random.uniform(5, 30))
            f = int(np.random.poisson(6) + 3)
            m = round(float(np.random.normal(2400, 500)), 2)
        elif p < 0.50: # Loyal
            r = int(np.random.uniform(25, 75))
            f = int(np.random.poisson(3) + 2)
            m = round(float(np.random.normal(1200, 300)), 2)
        elif p < 0.75: # At-Risk
            r = int(np.random.uniform(90, 180))
            f = int(np.random.poisson(2) + 1)
            m = round(float(np.random.normal(700, 200)), 2)
        else:          # Lost
            r = int(np.random.uniform(180, 365))
            f = 1
            m = round(float(np.random.exponential(120) + 40), 2)
            
        records.append({
            "customer_id": c_id,
            "recency_days": max(1, r),
            "frequency": max(1, f),
            "monetary": max(15.0, m),
        })
    return pd.DataFrame(records)

def train_customer_segmentation(
    data_path: str = None,
    output_dir: str = "ml/models",
    target_k: int = 4
):
    """Calculates RFM metrics, evaluates k-means clustering, and labels customer cohorts."""
    from sklearn.preprocessing import StandardScaler
    from sklearn.cluster import KMeans
    from sklearn.metrics import silhouette_score

    os.makedirs(output_dir, exist_ok=True)
    logger.info("Initializing Customer RFM & K-Means Segmentation Pipeline...")

    if data_path and os.path.exists(data_path):
        df = pd.read_csv(data_path)
    else:
        logger.info("Using simulated RFM customer profiles...")
        df = generate_sample_rfm_data()

    # Log-transform to handle right-skewed distributions
    df_rfm = df[["recency_days", "frequency", "monetary"]].copy()
    df_log = np.log1p(df_rfm)

    # Standard scale
    scaler = StandardScaler()
    scaled_features = scaler.fit_transform(df_log)

    # Evaluate Elbow and Silhouette scores for k in [3, 4, 5, 6]
    logger.info("Evaluating optimal clusters across k in [3, 4, 5, 6]:")
    eval_metrics = []
    for k in range(3, 7):
        km = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = km.fit_predict(scaled_features)
        sil = silhouette_score(scaled_features, labels)
        inertia = km.inertia_
        eval_metrics.append({"k": k, "inertia": round(float(inertia), 2), "silhouette": round(float(sil), 4)})
        logger.info(f" - k={k}: Inertia={inertia:.1f}, Silhouette Score={sil:.4f}")

    # Fit final K-Means with target_k=4
    final_kmeans = KMeans(n_clusters=target_k, random_state=42, n_init=10)
    df["cluster"] = final_kmeans.fit_predict(scaled_features)

    # Compute cluster aggregate centroids
    cluster_summary = df.groupby("cluster").agg(
        avg_recency=("recency_days", "mean"),
        avg_frequency=("frequency", "mean"),
        avg_monetary=("monetary", "mean"),
        customer_count=("customer_id", "count")
    ).reset_index()

    # Dynamic labeling based on centroid sorting
    # Champions: Highest Monetary, Low Recency
    # Lost: Lowest Monetary, High Recency
    sorted_by_monetary = cluster_summary.sort_values(by="avg_monetary", ascending=False)
    
    cluster_label_map = {}
    ordered_clusters = sorted_by_monetary["cluster"].tolist()
    
    cluster_label_map[ordered_clusters[0]] = "Champions"
    cluster_label_map[ordered_clusters[1]] = "Loyal"
    cluster_label_map[ordered_clusters[2]] = "At-Risk"
    cluster_label_map[ordered_clusters[3]] = "Lost"

    df["segment"] = df["cluster"].map(cluster_label_map)

    action_map = {
        "Champions": "VIP loyalty tier, exclusive preview access, personalized rewards.",
        "Loyal": "Upsell premium categories, bundle incentives, targeted re-engagement.",
        "At-Risk": "Win-back discount sequence, survey feedback, high-urgency promotions.",
        "Lost": "Low-cost reactivation emails during Black Friday or seasonal clearance.",
    }
    df["recommended_action"] = df["segment"].map(action_map)

    logger.info("==========================================")
    logger.info("       Customer Segment Summary           ")
    logger.info("==========================================")
    for seg, group in df.groupby("segment"):
        logger.info(f"[{seg.upper()}] Count: {len(group)} ({len(group)/len(df)*100:.1f}%) | "
                    f"Avg Recency: {group['recency_days'].mean():.1f}d | "
                    f"Avg Freq: {group['frequency'].mean():.1f} | "
                    f"Avg Spend: ${group['monetary'].mean():.2f}")
    logger.info("==========================================")

    # Save output artifacts
    out_csv = os.path.join(output_dir, "customer_segments_output.csv")
    df.to_csv(out_csv, index=False)
    logger.info(f"Saved customer segment table to {out_csv}")

    meta = {
        "model": "KMeans_RFM_Customer_Segmentation",
        "n_clusters": target_k,
        "silhouette_score": round(float(silhouette_score(scaled_features, df["cluster"])), 4),
        "cluster_evaluation": eval_metrics,
        "segments": {
            seg: {
                "count": int(len(group)),
                "pct": round(len(group)/len(df)*100, 2),
                "avg_recency": round(float(group["recency_days"].mean()), 1),
                "avg_frequency": round(float(group["frequency"].mean()), 2),
                "avg_monetary": round(float(group["monetary"].mean()), 2),
                "action": action_map[seg]
            }
            for seg, group in df.groupby("segment")
        }
    }
    with open(os.path.join(output_dir, "segmentation_metadata.json"), "w") as f:
        json.dump(meta, f, indent=2)

    return meta

if __name__ == "__main__":
    train_customer_segmentation()
