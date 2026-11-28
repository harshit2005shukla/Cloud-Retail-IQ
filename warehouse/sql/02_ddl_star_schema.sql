-- =============================================================================
-- CloudRetail IQ - Star Schema Warehouse DDL (BigQuery)
-- Partitioning & Clustering optimized for cost-effective OLAP queries.
-- =============================================================================

-- 1. Dim Customer
CREATE OR REPLACE TABLE `cloudretail_dw.dim_customer` (
  customer_key INT64 OPTIONS(description="Surrogate key generated via FARM_FINGERPRINT"),
  customer_id STRING NOT NULL,
  customer_unique_id STRING NOT NULL,
  customer_zip_code_prefix STRING,
  customer_city STRING,
  customer_state STRING,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
)
CLUSTER BY customer_state, customer_city;

-- 2. Dim Product
CREATE OR REPLACE TABLE `cloudretail_dw.dim_product` (
  product_key INT64 OPTIONS(description="Surrogate key generated via FARM_FINGERPRINT"),
  product_id STRING NOT NULL,
  product_category_name STRING,
  product_weight_g INT64,
  product_length_cm INT64,
  product_height_cm INT64,
  product_width_cm INT64,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
)
CLUSTER BY product_category_name;

-- 3. Dim Seller
CREATE OR REPLACE TABLE `cloudretail_dw.dim_seller` (
  seller_key INT64 OPTIONS(description="Surrogate key generated via FARM_FINGERPRINT"),
  seller_id STRING NOT NULL,
  seller_zip_code_prefix STRING,
  seller_city STRING,
  seller_state STRING,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
)
CLUSTER BY seller_state;

-- 4. Dim Payment
CREATE OR REPLACE TABLE `cloudretail_dw.dim_payment` (
  payment_key INT64 OPTIONS(description="Surrogate key for payment method type"),
  payment_type STRING NOT NULL,
  payment_type_category STRING,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
);

-- 5. Dim Date (Standard dimensional calendar)
CREATE OR REPLACE TABLE `cloudretail_dw.dim_date` (
  date_key INT64 OPTIONS(description="Date key formatted as YYYYMMDD"),
  full_date DATE NOT NULL,
  day_of_week INT64 NOT NULL,
  day_name STRING NOT NULL,
  day_of_month INT64 NOT NULL,
  day_of_year INT64 NOT NULL,
  week_of_year INT64 NOT NULL,
  month INT64 NOT NULL,
  month_name STRING NOT NULL,
  quarter INT64 NOT NULL,
  year INT64 NOT NULL,
  is_weekend BOOL NOT NULL,
  is_brazilian_holiday BOOL NOT NULL,
  holiday_name STRING
)
CLUSTER BY year, month;

-- 6. Fact Sales
-- Grain: One record per order item
-- Partitioned by order purchase date for high-performance time-slice scans
-- Clustered by customer_key and product_key for fast join filtering
CREATE OR REPLACE TABLE `cloudretail_dw.fact_sales` (
  sales_key STRING NOT NULL OPTIONS(description="Composite natural key: order_id || '_' || order_item_id"),
  order_id STRING NOT NULL,
  order_item_id INT64 NOT NULL,
  customer_key INT64 NOT NULL,
  product_key INT64 NOT NULL,
  seller_key INT64 NOT NULL,
  date_key INT64 NOT NULL,
  purchase_date DATE NOT NULL,
  payment_key INT64,
  price NUMERIC NOT NULL,
  freight_value NUMERIC NOT NULL,
  total_order_item_amount NUMERIC NOT NULL,
  payment_installments INT64,
  review_score INT64,
  order_status STRING NOT NULL,
  delivery_lead_time_days INT64,
  delivery_delay_days INT64,
  is_delayed BOOL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
)
PARTITION BY purchase_date
CLUSTER BY customer_key, product_key, seller_key;
