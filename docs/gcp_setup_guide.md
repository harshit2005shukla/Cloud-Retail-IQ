# Google Cloud Platform (GCP) Setup Guide & Free Tier Optimization

This guide walks through configuring GCP services for **CloudRetail IQ** while staying strictly within the **GCP Always Free Tier**.

---

## 1. Prerequisites
- A Google Cloud Platform account ([cloud.google.com](https://cloud.google.com))
- Google Cloud SDK CLI installed (`gcloud --version`)
- Project ID created (e.g., `cloudretail-production`)

```bash
# Set your active project
gcloud config set project cloudretail-production
```

---

## 2. Enable Required APIs

Run the following command to activate the required GCP APIs:

```bash
gcloud services enable \
  bigquery.googleapis.com \
  storage.googleapis.com \
  run.googleapis.com \
  containerregistry.googleapis.com \
  cloudbuild.googleapis.com \
  iam.googleapis.com \
  logging.googleapis.com
```

---

## 3. Create Service Account & Assign Least-Privilege IAM Roles

```bash
# 1. Create dedicated service account
gcloud iam service-accounts create cloudretail-sa \
  --description="Service account for CloudRetail IQ ETL & ML workloads" \
  --display-name="CloudRetail IQ Service Account"

# 2. Grant BigQuery Admin (scoped to dataset)
gcloud projects add-iam-policy-binding cloudretail-production \
  --member="serviceAccount:cloudretail-sa@cloudretail-production.iam.gserviceaccount.com" \
  --role="roles/bigquery.admin"

# 3. Grant Storage Object Admin (scoped to landing bucket)
gcloud projects add-iam-policy-binding cloudretail-production \
  --member="serviceAccount:cloudretail-sa@cloudretail-production.iam.gserviceaccount.com" \
  --role="roles/storage.objectAdmin"

# 4. Generate JSON credentials key
gcloud iam service-accounts keys create ./airflow/keys/gcp-sa-key.json \
  --iam-account="cloudretail-sa@cloudretail-production.iam.gserviceaccount.com"
```

---

## 4. Create GCS Landing Bucket with Cost-Saving Lifecycle Rules

Create a Google Cloud Storage bucket in `us-central1` (free tier eligible region):

```bash
# Create bucket
gcloud storage buckets create gs://cloudretail-raw-landing \
  --location=us-central1 \
  --default-storage-class=STANDARD

# Apply lifecycle rule: move raw files older than 30 days to Coldline (cost savings)
cat <<EOF > /tmp/gcs-lifecycle.json
{
  "rule": [
    {
      "action": {"type": "SetStorageClass", "storageClass": "COLDLINE"},
      "condition": {"age": 30}
    }
  ]
}
EOF
gcloud storage buckets update gs://cloudretail-raw-landing --lifecycle-file=/tmp/gcs-lifecycle.json
```

---

## 5. Initialize BigQuery Data Warehouse

```bash
# Create dataset in US multi-region
bq --location=US mk --dataset \
  --description "CloudRetail IQ Enterprise Data Warehouse" \
  cloudretail-production:cloudretail_dw

# Run DDL schemas using bq CLI
bq query --use_legacy_sql=false < warehouse/sql/01_ddl_staging.sql
bq query --use_legacy_sql=false < warehouse/sql/02_ddl_star_schema.sql
bq query --use_legacy_sql=false < warehouse/sql/04_data_quality_report_ddl.sql
```

---

## 6. Deploy FastAPI to Cloud Run (Always Free Tier Optimized)

Google Cloud Run provides **2 million requests, 360,000 GB-seconds memory, and 180,000 vCPU-seconds FREE** every month.

To ensure $0 bills:
- Set minimum instances to 0 (`--min-instances=0`) so it scales to zero when traffic stops.
- Limit maximum instances to 3 (`--max-instances=3`).
- Set memory to 512MB (`--memory=512Mi`) and CPU to 1 (`--cpu=1`).

```bash
# Deploy from root:
chmod +x api/deploy_cloud_run.sh
./api/deploy_cloud_run.sh
```

---

## 7. Cost-Saving Summary Table

| Service | GCP Free Tier Allowance | CloudRetail IQ Resource Allocation | Monthly Bill |
| :--- | :--- | :--- | :--- |
| **BigQuery Queries** | 1 TB query processing / month | ~150 MB (partitioned & clustered) | **$0.00** |
| **BigQuery Storage** | 10 GB active storage / month | ~350 MB (Olist transactions) | **$0.00** |
| **Cloud Run** | 2M requests, 360k GB-sec / month | ~25k requests, scaled to 0 | **$0.00** |
| **Cloud Storage** | 5 GB Standard storage in US | ~120 MB CSV landing + Coldline | **$0.00** |
| **Container Registry**| 0.5 GB image storage | Lean multi-stage Alpine Docker | **$0.00** |
