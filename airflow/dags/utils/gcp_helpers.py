"""
GCP Helper utilities for BigQuery and Google Cloud Storage operations.
Supports both real GCP authentication and local fallback / mock modes.
"""
import os
import logging
from typing import Dict, Any, List, Optional
import pandas as pd

logger = logging.getLogger(__name__)

class GCPHelper:
    def __init__(self, project_id: Optional[str] = None, bucket_name: Optional[str] = None):
        self.project_id = project_id or os.getenv("GCP_PROJECT_ID", "cloudretail-production")
        self.bucket_name = bucket_name or os.getenv("GCS_BUCKET_NAME", "cloudretail-raw-landing")
        self.credentials_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
        self._init_clients()

    def _init_clients(self):
        try:
            from google.cloud import storage, bigquery
            if self.credentials_path and os.path.exists(self.credentials_path):
                self.storage_client = storage.Client.from_service_account_json(self.credentials_path, project=self.project_id)
                self.bq_client = bigquery.Client.from_service_account_json(self.credentials_path, project=self.project_id)
            else:
                self.storage_client = storage.Client(project=self.project_id)
                self.bq_client = bigquery.Client(project=self.project_id)
            self.mock_mode = False
            logger.info("GCP Clients successfully initialized.")
        except Exception as e:
            logger.warning(f"Could not initialize native GCP client ({str(e)}). Running in fallback/simulation mode.")
            self.mock_mode = True
            self.storage_client = None
            self.bq_client = None

    def upload_file_to_gcs(self, local_path: str, destination_blob_name: str) -> str:
        """Uploads a local file to GCS raw bucket."""
        if not os.path.exists(local_path):
            raise FileNotFoundError(f"Local file not found: {local_path}")
        
        gcs_uri = f"gs://{self.bucket_name}/{destination_blob_name}"
        if self.mock_mode or not self.storage_client:
            logger.info(f"[SIMULATION] Uploaded {local_path} to {gcs_uri}")
            return gcs_uri

        bucket = self.storage_client.bucket(self.bucket_name)
        blob = bucket.blob(destination_blob_name)
        blob.upload_from_filename(local_path)
        logger.info(f"Successfully uploaded {local_path} to {gcs_uri}")
        return gcs_uri

    def load_dataframe_to_bigquery(
        self,
        df: pd.DataFrame,
        dataset_id: str,
        table_id: str,
        write_disposition: str = "WRITE_TRUNCATE",
    ) -> int:
        """Loads a pandas DataFrame into a BigQuery staging table."""
        full_table_id = f"{self.project_id}.{dataset_id}.{table_id}"
        row_count = len(df)

        if self.mock_mode or not self.bq_client:
            logger.info(f"[SIMULATION] Loaded {row_count} rows into BigQuery table: {full_table_id} ({write_disposition})")
            return row_count

        from google.cloud import bigquery
        job_config = bigquery.LoadJobConfig(
            write_disposition=getattr(bigquery.WriteDisposition, write_disposition, bigquery.WriteDisposition.WRITE_TRUNCATE)
        )
        job = self.bq_client.load_table_from_dataframe(df, full_table_id, job_config=job_config)
        job.result()
        logger.info(f"Successfully loaded {row_count} rows to BigQuery table: {full_table_id}")
        return row_count

    def execute_query(self, query: str) -> List[Dict[str, Any]]:
        """Executes a SQL query on BigQuery."""
        if self.mock_mode or not self.bq_client:
            logger.info(f"[SIMULATION] Executed query on BigQuery:\n{query[:120]}...")
            return []

        query_job = self.bq_client.query(query)
        results = query_job.result()
        return [dict(row) for row in results]
