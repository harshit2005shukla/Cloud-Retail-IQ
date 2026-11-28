-- =============================================================================
-- CloudRetail IQ - Production Analytical Queries (BigQuery)
-- Demonstrating advanced SQL: CTEs, Window Functions (LAG, RANK, DENSE_RANK, SUM OVER),
-- Cohort Analysis, RFM Aggregation, and Geographical Performance.
-- =============================================================================

-- =============================================================================
-- Query 1: Monthly Revenue & Month-over-Month (MoM) Growth using LAG()
-- Calculates monthly gross revenue, previous month revenue, and growth rate %.
-- =============================================================================
WITH monthly_revenue AS (
  SELECT
    d.year,
    d.month,
    d.month_name,
    FORMAT_DATE('%Y-%m', f.purchase_date) AS year_month,
    ROUND(SUM(f.price), 2) AS gross_revenue,
    COUNT(DISTINCT f.order_id) AS total_orders
  FROM `cloudretail_dw.fact_sales` f
  JOIN `cloudretail_dw.dim_date` d ON f.date_key = d.date_key
  GROUP BY d.year, d.month, d.month_name, year_month
),
mom_calc AS (
  SELECT
    year,
    month,
    month_name,
    year_month,
    gross_revenue,
    total_orders,
    LAG(gross_revenue, 1) OVER (ORDER BY year_month) AS prev_month_revenue
  FROM monthly_revenue
)
SELECT
  year_month,
  gross_revenue,
  COALESCE(prev_month_revenue, 0) AS prev_month_revenue,
  ROUND(gross_revenue - prev_month_revenue, 2) AS mom_dollar_growth,
  ROUND(SAFE_DIVIDE(gross_revenue - prev_month_revenue, prev_month_revenue) * 100, 2) AS mom_growth_pct,
  total_orders,
  ROUND(SAFE_DIVIDE(gross_revenue, total_orders), 2) AS monthly_aov
FROM mom_calc
ORDER BY year_month ASC;

-- =============================================================================
-- Query 2: Top 10 Best-Selling Product Categories by Revenue using DENSE_RANK()
-- Ranks categories by revenue, computing sales contribution % to overall GMV.
-- =============================================================================
WITH category_sales AS (
  SELECT
    COALESCE(p.product_category_name, 'uncategorized') AS category_name,
    ROUND(SUM(f.price), 2) AS total_category_revenue,
    COUNT(f.sales_key) AS total_items_sold,
    COUNT(DISTINCT f.order_id) AS distinct_orders,
    ROUND(AVG(f.price), 2) AS avg_item_price
  FROM `cloudretail_dw.fact_sales` f
  JOIN `cloudretail_dw.dim_product` p ON f.product_key = p.product_key
  GROUP BY category_name
),
ranked_categories AS (
  SELECT
    category_name,
    total_category_revenue,
    total_items_sold,
    distinct_orders,
    avg_item_price,
    DENSE_RANK() OVER (ORDER BY total_category_revenue DESC) AS revenue_rank,
    SUM(total_category_revenue) OVER () AS total_platform_revenue
  FROM category_sales
)
SELECT
  revenue_rank,
  category_name,
  total_category_revenue,
  total_items_sold,
  distinct_orders,
  avg_item_price,
  ROUND((total_category_revenue / total_platform_revenue) * 100, 2) AS pct_of_total_gmv
FROM ranked_categories
WHERE revenue_rank <= 10
ORDER BY revenue_rank ASC;

-- =============================================================================
-- Query 3: Customer Cohort Retention Analysis (Monthly Cohorts)
-- Tracks customer cohort activity over 6 months from first purchase.
-- =============================================================================
WITH customer_first_purchase AS (
  SELECT
    c.customer_unique_id,
    DATE_TRUNC(MIN(f.purchase_date), MONTH) AS cohort_month
  FROM `cloudretail_dw.fact_sales` f
  JOIN `cloudretail_dw.dim_customer` c ON f.customer_key = c.customer_key
  GROUP BY c.customer_unique_id
),
customer_orders AS (
  SELECT
    c.customer_unique_id,
    DATE_TRUNC(f.purchase_date, MONTH) AS order_month
  FROM `cloudretail_dw.fact_sales` f
  JOIN `cloudretail_dw.dim_customer` c ON f.customer_key = c.customer_key
  GROUP BY c.customer_unique_id, order_month
),
cohort_activity AS (
  SELECT
    fp.cohort_month,
    DATE_DIFF(o.order_month, fp.cohort_month, MONTH) AS month_number,
    COUNT(DISTINCT o.customer_unique_id) AS active_customers
  FROM customer_first_purchase fp
  JOIN customer_orders o ON fp.customer_unique_id = o.customer_unique_id
  GROUP BY fp.cohort_month, month_number
),
cohort_sizes AS (
  SELECT
    cohort_month,
    COUNT(DISTINCT customer_unique_id) AS cohort_size
  FROM customer_first_purchase
  GROUP BY cohort_month
)
SELECT
  FORMAT_DATE('%Y-%m', a.cohort_month) AS cohort_month,
  s.cohort_size,
  a.month_number,
  a.active_customers,
  ROUND((a.active_customers / s.cohort_size) * 100, 2) AS retention_rate_pct
FROM cohort_activity a
JOIN cohort_sizes s ON a.cohort_month = s.cohort_month
WHERE a.month_number BETWEEN 0 AND 6
ORDER BY a.cohort_month, a.month_number;

-- =============================================================================
-- Query 4: Cumulative Running Total Revenue by Day using Window Framing
-- Window frame: ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
-- =============================================================================
WITH daily_sales AS (
  SELECT
    f.purchase_date,
    ROUND(SUM(f.price), 2) AS daily_revenue,
    COUNT(DISTINCT f.order_id) AS daily_orders
  FROM `cloudretail_dw.fact_sales` f
  GROUP BY f.purchase_date
)
SELECT
  purchase_date,
  daily_revenue,
  daily_orders,
  ROUND(SUM(daily_revenue) OVER (
    ORDER BY purchase_date 
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ), 2) AS cumulative_running_revenue,
  ROUND(AVG(daily_revenue) OVER (
    ORDER BY purchase_date 
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  ), 2) AS rolling_7d_avg_revenue
FROM daily_sales
ORDER BY purchase_date ASC;

-- =============================================================================
-- Query 5: Average Order Value (AOV) and Item Count per Order across States
-- Evaluates state geographic performance, freight-to-price ratio, and order sizing.
-- =============================================================================
WITH state_orders AS (
  SELECT
    c.customer_state,
    f.order_id,
    SUM(f.price) AS order_subtotal,
    SUM(f.freight_value) AS order_freight,
    COUNT(f.sales_key) AS items_in_order
  FROM `cloudretail_dw.fact_sales` f
  JOIN `cloudretail_dw.dim_customer` c ON f.customer_key = c.customer_key
  GROUP BY c.customer_state, f.order_id
)
SELECT
  customer_state,
  COUNT(order_id) AS total_orders,
  ROUND(AVG(order_subtotal), 2) AS avg_order_value,
  ROUND(AVG(order_freight), 2) AS avg_freight_per_order,
  ROUND(AVG(order_freight) / NULLIF(AVG(order_subtotal), 0) * 100, 2) AS freight_to_price_ratio_pct,
  ROUND(AVG(items_in_order), 2) AS avg_items_per_order,
  ROUND(SUM(order_subtotal), 2) AS total_state_revenue
FROM state_orders
GROUP BY customer_state
HAVING total_orders >= 50
ORDER BY total_state_revenue DESC;

-- =============================================================================
-- Query 6: RFM (Recency, Frequency, Monetary) Feature Extraction Query
-- Generates baseline metrics consumed by the K-Means clustering ML pipeline.
-- =============================================================================
DECLARE reference_date DATE DEFAULT (
  SELECT DATE_ADD(MAX(purchase_date), INTERVAL 1 DAY) FROM `cloudretail_dw.fact_sales`
);

WITH customer_rfm_raw AS (
  SELECT
    c.customer_unique_id,
    c.customer_city,
    c.customer_state,
    DATE_DIFF(reference_date, MAX(f.purchase_date), DAY) AS recency_days,
    COUNT(DISTINCT f.order_id) AS frequency,
    ROUND(SUM(f.price), 2) AS monetary
  FROM `cloudretail_dw.fact_sales` f
  JOIN `cloudretail_dw.dim_customer` c ON f.customer_key = c.customer_key
  GROUP BY c.customer_unique_id, c.customer_city, c.customer_state
),
rfm_quantiles AS (
  SELECT
    customer_unique_id,
    customer_city,
    customer_state,
    recency_days,
    frequency,
    monetary,
    NTILE(5) OVER (ORDER BY recency_days DESC) AS r_score, -- Lower recency is better (higher score)
    NTILE(5) OVER (ORDER BY frequency ASC) AS f_score,
    NTILE(5) OVER (ORDER BY monetary ASC) AS m_score
  FROM customer_rfm_raw
)
SELECT
  customer_unique_id,
  customer_city,
  customer_state,
  recency_days,
  frequency,
  monetary,
  r_score,
  f_score,
  m_score,
  CONCAT(CAST(r_score AS STRING), CAST(f_score AS STRING), CAST(m_score AS STRING)) AS rfm_cell
FROM rfm_quantiles
ORDER BY monetary DESC;

-- =============================================================================
-- Query 7: Delivery Performance & Review Score Correlation by Seller State
-- Analyzes lead times, delivery delays, and customer satisfaction.
-- =============================================================================
SELECT
  s.seller_state,
  COUNT(DISTINCT f.order_id) AS delivered_orders,
  ROUND(AVG(f.delivery_lead_time_days), 1) AS avg_lead_time_days,
  ROUND(AVG(f.delivery_delay_days), 1) AS avg_delay_days,
  ROUND(SAFE_DIVIDE(COUNTIF(f.is_delayed = TRUE), COUNT(*)) * 100, 2) AS delay_rate_pct,
  ROUND(AVG(f.review_score), 2) AS avg_customer_rating,
  ROUND(SAFE_DIVIDE(COUNTIF(f.review_score = 5), COUNT(*)) * 100, 2) AS five_star_pct,
  ROUND(SAFE_DIVIDE(COUNTIF(f.review_score = 1), COUNT(*)) * 100, 2) AS one_star_pct
FROM `cloudretail_dw.fact_sales` f
JOIN `cloudretail_dw.dim_seller` s ON f.seller_key = s.seller_key
WHERE f.delivery_lead_time_days IS NOT NULL
GROUP BY s.seller_state
HAVING delivered_orders >= 20
ORDER BY delivered_orders DESC;

-- =============================================================================
-- Query 8: Repeat Customer Rate and Share of Wallet Analysis
-- Measures one-time vs multi-order buyers, total customer lifetime value.
-- =============================================================================
WITH customer_order_counts AS (
  SELECT
    c.customer_unique_id,
    COUNT(DISTINCT f.order_id) AS total_orders,
    SUM(f.price) AS total_spend
  FROM `cloudretail_dw.fact_sales` f
  JOIN `cloudretail_dw.dim_customer` c ON f.customer_key = c.customer_key
  GROUP BY c.customer_unique_id
),
customer_buckets AS (
  SELECT
    customer_unique_id,
    total_orders,
    total_spend,
    CASE 
      WHEN total_orders = 1 THEN '1_single_purchase'
      WHEN total_orders = 2 THEN '2_two_purchases'
      WHEN total_orders BETWEEN 3 AND 5 THEN '3_three_to_five_purchases'
      ELSE '4_power_buyer_6_plus'
    END AS purchase_frequency_tier
  FROM customer_order_counts
)
SELECT
  purchase_frequency_tier,
  COUNT(customer_unique_id) AS total_customers,
  ROUND(COUNT(customer_unique_id) / SUM(COUNT(customer_unique_id)) OVER () * 100, 2) AS pct_of_user_base,
  ROUND(SUM(total_spend), 2) AS total_tier_revenue,
  ROUND(SUM(total_spend) / SUM(SUM(total_spend)) OVER () * 100, 2) AS pct_of_total_revenue,
  ROUND(AVG(total_spend), 2) AS avg_clv_per_tier
FROM customer_buckets
GROUP BY purchase_frequency_tier
ORDER BY purchase_frequency_tier ASC;
