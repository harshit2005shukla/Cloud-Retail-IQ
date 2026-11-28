-- =============================================================================
-- CloudRetail IQ - BigQuery Data Quality Audit Table DDL
-- Table: dq_quality_reports
-- =============================================================================

CREATE TABLE IF NOT EXISTS `cloudretail_dw.dq_quality_reports` (
  report_id STRING DEFAULT GENERATE_UUID(),
  pipeline_run_id STRING,
  check_name STRING NOT NULL,
  table_name STRING NOT NULL,
  check_type STRING NOT NULL, -- 'NULL_CHECK', 'DUPLICATE_CHECK', 'REFERENTIAL_INTEGRITY', 'RANGE_CHECK', 'ROW_COUNT_RECONCILIATION'
  severity STRING NOT NULL,   -- 'CRITICAL', 'WARNING'
  passed BOOL NOT NULL,
  total_records INT64 NOT NULL,
  failed_records INT64 NOT NULL,
  failure_rate NUMERIC NOT NULL,
  details STRING,
  executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
)
PARTITION BY DATE(executed_at);

-- Example DQ Verification Query Executed by Airflow
-- Checks null keys in fact_sales
INSERT INTO `cloudretail_dw.dq_quality_reports` (pipeline_run_id, check_name, table_name, check_type, severity, passed, total_records, failed_records, failure_rate, details)
WITH audit AS (
  SELECT
    COUNT(*) AS total_count,
    COUNTIF(customer_key IS NULL OR product_key IS NULL OR date_key IS NULL) AS invalid_count
  FROM `cloudretail_dw.fact_sales`
)
SELECT
  'AIRFLOW_DAG_RUN_LATEST',
  'fact_sales_keys_not_null',
  'fact_sales',
  'NULL_CHECK',
  'CRITICAL',
  (invalid_count = 0),
  total_count,
  invalid_count,
  ROUND(SAFE_DIVIDE(invalid_count, total_count) * 100, 2),
  CONCAT('Checked foreign keys: ', invalid_count, ' invalid key records found.')
FROM audit;
