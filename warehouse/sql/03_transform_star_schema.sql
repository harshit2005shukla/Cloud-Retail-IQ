-- =============================================================================
-- CloudRetail IQ - Star Schema ETL Transformation Pipeline (BigQuery)
-- Uses Common Table Expressions (CTEs), window functions, and deterministic hashing.
-- =============================================================================

-- 1. Populate dim_date (2020 through 2026)
INSERT INTO `cloudretail_dw.dim_date`
WITH date_series AS (
  SELECT day
  FROM UNNEST(GENERATE_DATE_ARRAY('2020-01-01', '2026-12-31', INTERVAL 1 DAY)) AS day
)
SELECT
  CAST(FORMAT_DATE('%Y%m%d', day) AS INT64) AS date_key,
  day AS full_date,
  EXTRACT(DAYOFWEEK FROM day) AS day_of_week,
  FORMAT_DATE('%A', day) AS day_name,
  EXTRACT(DAY FROM day) AS day_of_month,
  EXTRACT(DAYOFYEAR FROM day) AS day_of_year,
  EXTRACT(ISOWEEK FROM day) AS week_of_year,
  EXTRACT(MONTH FROM day) AS month,
  FORMAT_DATE('%B', day) AS month_name,
  EXTRACT(QUARTER FROM day) AS quarter,
  EXTRACT(YEAR FROM day) AS year,
  CASE WHEN EXTRACT(DAYOFWEEK FROM day) IN (1, 7) THEN TRUE ELSE FALSE END AS is_weekend,
  -- Brazilian statutory holidays flag
  CASE 
    WHEN FORMAT_DATE('%m-%d', day) IN ('01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '12-25') THEN TRUE
    ELSE FALSE
  END AS is_brazilian_holiday,
  CASE 
    WHEN FORMAT_DATE('%m-%d', day) = '01-01' THEN 'Ano Novo'
    WHEN FORMAT_DATE('%m-%d', day) = '04-21' THEN 'Tiradentes'
    WHEN FORMAT_DATE('%m-%d', day) = '05-01' THEN 'Dia do Trabalho'
    WHEN FORMAT_DATE('%m-%d', day) = '09-07' THEN 'Independência do Brasil'
    WHEN FORMAT_DATE('%m-%d', day) = '10-12' THEN 'Nossa Senhora Aparecida'
    WHEN FORMAT_DATE('%m-%d', day) = '11-02' THEN 'Finados'
    WHEN FORMAT_DATE('%m-%d', day) = '11-15' THEN 'Proclamação da República'
    WHEN FORMAT_DATE('%m-%d', day) = '12-25' THEN 'Natal'
    ELSE NULL
  END AS holiday_name
FROM date_series;

-- 2. Populate dim_customer with Deduplication
INSERT INTO `cloudretail_dw.dim_customer`
WITH deduped_customers AS (
  SELECT
    customer_id,
    customer_unique_id,
    customer_zip_code_prefix,
    TRIM(LOWER(customer_city)) AS customer_city,
    UPPER(TRIM(customer_state)) AS customer_state,
    ROW_NUMBER() OVER(PARTITION BY customer_id ORDER BY ingestion_timestamp DESC) AS rn
  FROM `cloudretail_dw.stg_customers`
)
SELECT
  FARM_FINGERPRINT(customer_id) AS customer_key,
  customer_id,
  customer_unique_id,
  customer_zip_code_prefix,
  customer_city,
  customer_state,
  CURRENT_TIMESTAMP() AS created_at
FROM deduped_customers
WHERE rn = 1;

-- 3. Populate dim_product with Deduplication and Category Cleanups
INSERT INTO `cloudretail_dw.dim_product`
WITH deduped_products AS (
  SELECT
    product_id,
    COALESCE(NULLIF(TRIM(product_category_name), ''), 'uncategorized') AS product_category_name,
    product_weight_g,
    product_length_cm,
    product_height_cm,
    product_width_cm,
    ROW_NUMBER() OVER(PARTITION BY product_id ORDER BY ingestion_timestamp DESC) AS rn
  FROM `cloudretail_dw.stg_products`
)
SELECT
  FARM_FINGERPRINT(product_id) AS product_key,
  product_id,
  product_category_name,
  product_weight_g,
  product_length_cm,
  product_height_cm,
  product_width_cm,
  CURRENT_TIMESTAMP() AS created_at
FROM deduped_products
WHERE rn = 1;

-- 4. Populate dim_seller
INSERT INTO `cloudretail_dw.dim_seller`
WITH deduped_sellers AS (
  SELECT
    seller_id,
    seller_zip_code_prefix,
    TRIM(LOWER(seller_city)) AS seller_city,
    UPPER(TRIM(seller_state)) AS seller_state,
    ROW_NUMBER() OVER(PARTITION BY seller_id ORDER BY ingestion_timestamp DESC) AS rn
  FROM `cloudretail_dw.stg_sellers`
)
SELECT
  FARM_FINGERPRINT(seller_id) AS seller_key,
  seller_id,
  seller_zip_code_prefix,
  seller_city,
  seller_state,
  CURRENT_TIMESTAMP() AS created_at
FROM deduped_sellers
WHERE rn = 1;

-- 5. Populate dim_payment
INSERT INTO `cloudretail_dw.dim_payment`
WITH distinct_payments AS (
  SELECT DISTINCT
    payment_type
  FROM `cloudretail_dw.stg_payments`
  WHERE payment_type IS NOT NULL
)
SELECT
  FARM_FINGERPRINT(payment_type) AS payment_key,
  payment_type,
  CASE 
    WHEN payment_type IN ('credit_card', 'debit_card') THEN 'card'
    WHEN payment_type = 'boleto' THEN 'voucher_banking'
    WHEN payment_type = 'voucher' THEN 'store_credit'
    ELSE 'other'
  END AS payment_type_category,
  CURRENT_TIMESTAMP() AS created_at
FROM distinct_payments;

-- 6. Populate fact_sales with Aggregated Payments & Reviews
INSERT INTO `cloudretail_dw.fact_sales`
WITH payment_aggregated AS (
  SELECT
    order_id,
    payment_type,
    MAX(payment_installments) AS max_installments,
    SUM(payment_value) AS total_payment_value,
    ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY SUM(payment_value) DESC) AS rank_pay
  FROM `cloudretail_dw.stg_payments`
  GROUP BY order_id, payment_type
),
primary_payment AS (
  SELECT
    order_id,
    payment_type,
    max_installments
  FROM payment_aggregated
  WHERE rank_pay = 1
),
review_aggregated AS (
  SELECT
    order_id,
    ROUND(AVG(review_score)) AS avg_review_score,
    ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY MAX(review_creation_date) DESC) AS rank_rev
  FROM `cloudretail_dw.stg_reviews`
  GROUP BY order_id
),
primary_review AS (
  SELECT
    order_id,
    CAST(avg_review_score AS INT64) AS review_score
  FROM review_aggregated
  WHERE rank_rev = 1
),
cleaned_orders AS (
  SELECT
    order_id,
    customer_id,
    order_status,
    order_purchase_timestamp,
    DATE(order_purchase_timestamp) AS purchase_date,
    CAST(FORMAT_DATE('%Y%m%d', DATE(order_purchase_timestamp)) AS INT64) AS date_key,
    order_delivered_customer_date,
    order_estimated_delivery_date,
    DATE_DIFF(DATE(order_delivered_customer_date), DATE(order_purchase_timestamp), DAY) AS delivery_lead_time_days,
    DATE_DIFF(DATE(order_delivered_customer_date), DATE(order_estimated_delivery_date), DAY) AS delivery_delay_days,
    CASE 
      WHEN DATE(order_delivered_customer_date) > DATE(order_estimated_delivery_date) THEN TRUE 
      ELSE FALSE 
    END AS is_delayed,
    ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY ingestion_timestamp DESC) AS rn
  FROM `cloudretail_dw.stg_orders`
  WHERE order_status NOT IN ('canceled', 'unavailable')
),
valid_items AS (
  SELECT
    order_id,
    order_item_id,
    product_id,
    seller_id,
    price,
    freight_value,
    (price + freight_value) AS total_amount,
    ROW_NUMBER() OVER (PARTITION BY order_id, order_item_id ORDER BY ingestion_timestamp DESC) AS rn
  FROM `cloudretail_dw.stg_order_items`
  WHERE price > 0
)
SELECT
  CONCAT(i.order_id, '_', CAST(i.order_item_id AS STRING)) AS sales_key,
  i.order_id,
  i.order_item_id,
  FARM_FINGERPRINT(o.customer_id) AS customer_key,
  FARM_FINGERPRINT(i.product_id) AS product_key,
  FARM_FINGERPRINT(i.seller_id) AS seller_key,
  o.date_key,
  o.purchase_date,
  FARM_FINGERPRINT(p.payment_type) AS payment_key,
  i.price,
  i.freight_value,
  i.total_amount AS total_order_item_amount,
  COALESCE(p.max_installments, 1) AS payment_installments,
  COALESCE(r.review_score, 5) AS review_score,
  o.order_status,
  o.delivery_lead_time_days,
  o.delivery_delay_days,
  o.is_delayed,
  CURRENT_TIMESTAMP() AS created_at
FROM valid_items i
INNER JOIN cleaned_orders o ON i.order_id = o.order_id AND o.rn = 1
LEFT JOIN primary_payment p ON i.order_id = p.order_id
LEFT JOIN primary_review r ON i.order_id = r.order_id
WHERE i.rn = 1;
