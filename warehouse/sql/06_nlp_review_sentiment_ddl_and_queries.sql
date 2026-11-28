-- =============================================================================
-- CloudRetail IQ - Customer Review Intelligence & NLP Warehouse Integration
-- BigQuery DDL: fact_review_sentiment
-- Joins with dim_product and dim_seller for multi-dimensional text analytics.
-- =============================================================================

-- 1. DDL for fact_review_sentiment
CREATE OR REPLACE TABLE `cloudretail_dw.fact_review_sentiment` (
  review_sentiment_key STRING NOT NULL OPTIONS(description="Surrogate key: review_id || '_' || order_id"),
  review_id STRING NOT NULL,
  order_id STRING NOT NULL,
  product_key INT64 NOT NULL OPTIONS(description="Foreign key to dim_product"),
  seller_key INT64 NOT NULL OPTIONS(description="Foreign key to dim_seller"),
  customer_key INT64 NOT NULL OPTIONS(description="Foreign key to dim_customer"),
  date_key INT64 NOT NULL OPTIONS(description="Foreign key to dim_date"),
  review_score INT64 NOT NULL,
  sentiment STRING NOT NULL OPTIONS(description="'positive' | 'neutral' | 'negative'"),
  confidence NUMERIC NOT NULL OPTIONS(description="Model prediction confidence score [0.0 - 1.0]"),
  topic STRING NOT NULL OPTIONS(description="Complaint / feedback theme extracted via NMF"),
  cleaned_text STRING,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP()
)
PARTITION BY RANGE_BUCKET(review_score, GENERATE_ARRAY(1, 6, 1))
CLUSTER BY sentiment, topic, product_key;

-- =============================================================================
-- Query 1: Sentiment Breakdown & Net Sentiment Score by Product Category
-- Computes positive %, negative %, and Net Sentiment Index across top categories.
-- =============================================================================
WITH category_sentiments AS (
  SELECT
    COALESCE(p.product_category_name, 'uncategorized') AS category_name,
    COUNT(r.review_sentiment_key) AS total_reviews,
    COUNTIF(r.sentiment = 'positive') AS positive_reviews,
    COUNTIF(r.sentiment = 'neutral') AS neutral_reviews,
    COUNTIF(r.sentiment = 'negative') AS negative_reviews,
    ROUND(AVG(r.confidence), 3) AS avg_confidence,
    ROUND(AVG(r.review_score), 2) AS avg_stars
  FROM `cloudretail_dw.fact_review_sentiment` r
  JOIN `cloudretail_dw.dim_product` p ON r.product_key = p.product_key
  GROUP BY category_name
  HAVING total_reviews >= 30
)
SELECT
  category_name,
  total_reviews,
  ROUND((positive_reviews / total_reviews) * 100, 1) AS positive_pct,
  ROUND((neutral_reviews / total_reviews) * 100, 1) AS neutral_pct,
  ROUND((negative_reviews / total_reviews) * 100, 1) AS negative_pct,
  ROUND(((positive_reviews - negative_reviews) / total_reviews) * 100, 1) AS net_sentiment_score,
  avg_stars,
  avg_confidence
FROM category_sentiments
ORDER BY total_reviews DESC, net_sentiment_score DESC;

-- =============================================================================
-- Query 2: Seller-Wise Negative Review Rate & Top Complaint Topic (RANK)
-- Ranks sellers by defect/complaint frequency to identify merchants needing intervention.
-- =============================================================================
WITH seller_sentiment_agg AS (
  SELECT
    s.seller_id,
    s.seller_state,
    s.seller_city,
    COUNT(r.review_sentiment_key) AS total_reviews,
    COUNTIF(r.sentiment = 'negative') AS negative_count,
    ROUND(SAFE_DIVIDE(COUNTIF(r.sentiment = 'negative'), COUNT(*)) * 100, 2) AS negative_rate_pct,
    APPROX_TOP_COUNT(r.topic, 1)[OFFSET(0)].value AS primary_complaint_theme
  FROM `cloudretail_dw.fact_review_sentiment` r
  JOIN `cloudretail_dw.dim_seller` s ON r.seller_key = s.seller_key
  GROUP BY s.seller_id, s.seller_state, s.seller_city
  HAVING total_reviews >= 15
),
ranked_sellers AS (
  SELECT
    seller_id,
    seller_state,
    seller_city,
    total_reviews,
    negative_count,
    negative_rate_pct,
    primary_complaint_theme,
    DENSE_RANK() OVER (ORDER BY negative_rate_pct DESC, negative_count DESC) AS risk_rank
  FROM seller_sentiment_agg
)
SELECT
  risk_rank,
  seller_id,
  seller_state,
  seller_city,
  total_reviews,
  negative_count,
  negative_rate_pct,
  primary_complaint_theme
FROM ranked_sellers
WHERE risk_rank <= 15
ORDER BY risk_rank ASC;

-- =============================================================================
-- Query 3: Monthly Customer Sentiment Trend with 3-Month Moving Average (Window Function)
-- Tracks platform satisfaction trajectories and detects emerging systemic friction.
-- =============================================================================
WITH monthly_sentiment AS (
  SELECT
    FORMAT_DATE('%Y-%m', d.full_date) AS year_month,
    COUNT(r.review_sentiment_key) AS monthly_reviews,
    COUNTIF(r.sentiment = 'positive') AS pos_count,
    COUNTIF(r.sentiment = 'negative') AS neg_count,
    ROUND(SAFE_DIVIDE(COUNTIF(r.sentiment = 'positive'), COUNT(*)) * 100, 2) AS pos_rate_pct,
    ROUND(SAFE_DIVIDE(COUNTIF(r.sentiment = 'negative'), COUNT(*)) * 100, 2) AS neg_rate_pct
  FROM `cloudretail_dw.fact_review_sentiment` r
  JOIN `cloudretail_dw.dim_date` d ON r.date_key = d.date_key
  GROUP BY year_month
)
SELECT
  year_month,
  monthly_reviews,
  pos_rate_pct,
  neg_rate_pct,
  ROUND(AVG(pos_rate_pct) OVER (
    ORDER BY year_month 
    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
  ), 2) AS rolling_3m_positive_rate_pct,
  ROUND(AVG(neg_rate_pct) OVER (
    ORDER BY year_month 
    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
  ), 2) AS rolling_3m_negative_rate_pct,
  ROUND(pos_rate_pct - neg_rate_pct, 2) AS monthly_sentiment_spread
FROM monthly_sentiment
ORDER BY year_month ASC;
