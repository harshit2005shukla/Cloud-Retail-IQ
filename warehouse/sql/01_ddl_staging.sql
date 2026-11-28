-- =============================================================================
-- CloudRetail IQ - BigQuery Staging Schema DDL
-- Dataset: cloudretail_dw
-- Description: Raw landing tables mirroring Olist E-Commerce schema.
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS `cloudretail_dw`
OPTIONS(
  location = 'US',
  description = 'CloudRetail IQ Enterprise Data Warehouse'
);

-- 1. Staging Orders
CREATE OR REPLACE TABLE `cloudretail_dw.stg_orders` (
  order_id STRING OPTIONS(description="Unique identifier of the order"),
  customer_id STRING OPTIONS(description="Key to the customer table"),
  order_status STRING OPTIONS(description="Reference to order status (delivered, shipped, etc.)"),
  order_purchase_timestamp TIMESTAMP OPTIONS(description="Timestamp of purchase purchase"),
  order_approved_at TIMESTAMP OPTIONS(description="Timestamp of payment approval"),
  order_delivered_carrier_date TIMESTAMP OPTIONS(description="Timestamp order posted to carrier"),
  order_delivered_customer_date TIMESTAMP OPTIONS(description="Timestamp order delivered to customer"),
  order_estimated_delivery_date TIMESTAMP OPTIONS(description="Estimated delivery date informing customer"),
  ingestion_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
);

-- 2. Staging Order Items
CREATE OR REPLACE TABLE `cloudretail_dw.stg_order_items` (
  order_id STRING,
  order_item_id INT64,
  product_id STRING,
  seller_id STRING,
  shipping_limit_date TIMESTAMP,
  price NUMERIC,
  freight_value NUMERIC,
  ingestion_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
);

-- 3. Staging Customers
CREATE OR REPLACE TABLE `cloudretail_dw.stg_customers` (
  customer_id STRING,
  customer_unique_id STRING,
  customer_zip_code_prefix STRING,
  customer_city STRING,
  customer_state STRING,
  ingestion_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
);

-- 4. Staging Products
CREATE OR REPLACE TABLE `cloudretail_dw.stg_products` (
  product_id STRING,
  product_category_name STRING,
  product_name_lenght INT64,
  product_description_lenght INT64,
  product_photos_qty INT64,
  product_weight_g INT64,
  product_length_cm INT64,
  product_height_cm INT64,
  product_width_cm INT64,
  ingestion_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
);

-- 5. Staging Payments
CREATE OR REPLACE TABLE `cloudretail_dw.stg_payments` (
  order_id STRING,
  payment_sequential INT64,
  payment_type STRING,
  payment_installments INT64,
  payment_value NUMERIC,
  ingestion_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
);

-- 6. Staging Reviews
CREATE OR REPLACE TABLE `cloudretail_dw.stg_reviews` (
  review_id STRING,
  order_id STRING,
  review_score INT64,
  review_comment_title STRING,
  review_comment_message STRING,
  review_creation_date TIMESTAMP,
  review_answer_timestamp TIMESTAMP,
  ingestion_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
);

-- 7. Staging Sellers
CREATE OR REPLACE TABLE `cloudretail_dw.stg_sellers` (
  seller_id STRING,
  seller_zip_code_prefix STRING,
  seller_city STRING,
  seller_state STRING,
  ingestion_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
);
