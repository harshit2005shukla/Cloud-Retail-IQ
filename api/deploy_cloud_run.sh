#!/bin/bash
# =============================================================================
# CloudRetail IQ - Google Cloud Run Deployment Script
# Deploys FastAPI container to Cloud Run within GCP Free Tier constraints.
# =============================================================================
set -euo pipefail

# Configuration
PROJECT_ID="${GCP_PROJECT_ID:-cloudretail-production}"
REGION="${GCP_REGION:-us-central1}"
SERVICE_NAME="cloudretail-fastapi-service"
IMAGE_TAG="gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest"

echo "=== Deploying ${SERVICE_NAME} to Google Cloud Run (${REGION}) ==="

# 1. Enable required GCP APIs
echo "--> Enabling required APIs..."
gcloud services enable \
  run.googleapis.com \
  containerregistry.googleapis.com \
  bigquery.googleapis.com \
  cloudbuild.googleapis.com \
  --project="${PROJECT_ID}"

# 2. Build container image using Cloud Build
echo "--> Building container image with Google Cloud Build..."
gcloud builds submit --tag "${IMAGE_TAG}" --project="${PROJECT_ID}"

# 3. Deploy to Cloud Run (Free Tier optimized: 1 CPU, 512MB RAM, min-instances 0)
echo "--> Deploying image to Cloud Run..."
gcloud run deploy "${SERVICE_NAME}" \
  --image "${IMAGE_TAG}" \
  --platform managed \
  --region "${REGION}" \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 3 \
  --concurrency 80 \
  --timeout 300 \
  --set-env-vars "ENVIRONMENT=production,GCP_PROJECT_ID=${PROJECT_ID},BIGQUERY_DATASET=cloudretail_dw" \
  --project="${PROJECT_ID}"

echo "=== Deployment Successfully Completed! ==="
gcloud run services describe "${SERVICE_NAME}" --platform managed --region "${REGION}" --format="value(status.url)"
