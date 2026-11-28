"use client";

import React, { useState } from "react";
import { Database, Play, Copy, Check, Sparkles, Terminal } from "lucide-react";

interface QueryItem {
  id: string;
  title: string;
  category: string;
  description: string;
  sql: string;
  sampleColumns: string[];
  sampleRows: any[][];
}

const ANALYTICAL_QUERIES: QueryItem[] = [
  {
    id: "q1_mom_growth",
    title: "1. Monthly Revenue & MoM Growth (LAG)",
    category: "Window Functions",
    description: "Calculates monthly gross revenue, previous month revenue via LAG(), and MoM growth percentage.",
    sql: `WITH monthly_revenue AS (
  SELECT
    FORMAT_DATE('%Y-%m', f.purchase_date) AS year_month,
    ROUND(SUM(f.price), 2) AS gross_revenue,
    COUNT(DISTINCT f.order_id) AS total_orders
  FROM \`cloudretail_dw.fact_sales\` f
  GROUP BY year_month
),
mom_calc AS (
  SELECT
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
ORDER BY year_month ASC;`,
    sampleColumns: ["year_month", "gross_revenue", "prev_month_revenue", "mom_dollar_growth", "mom_growth_pct", "total_orders", "monthly_aov"],
    sampleRows: [
      ["2023-09", "$1,145,600.75", "$1,089,200.00", "+$56,400.75", "+5.18%", "8,520", "$134.46"],
      ["2023-10", "$1,210,400.30", "$1,145,600.75", "+$64,799.55", "+5.66%", "8,940", "$135.39"],
      ["2023-11", "$1,589,300.90", "$1,210,400.30", "+$378,900.60", "+31.30%", "11,450", "$138.80"],
      ["2023-12", "$1,452,100.40", "$1,589,300.90", "-$137,200.50", "-8.63%", "10,420", "$139.36"],
      ["2024-01", "$1,284,900.20", "$1,452,100.40", "-$167,200.20", "-11.51%", "9,310", "$138.01"],
      ["2024-02", "$1,342,600.00", "$1,284,900.20", "+$57,699.80", "+4.49%", "9,680", "$138.70"],
    ],
  },
  {
    id: "q2_top_categories",
    title: "2. Top 10 Best-Selling Categories (DENSE_RANK)",
    category: "Ranking & Aggregation",
    description: "Ranks categories by total GMV, items sold, and share of total marketplace revenue.",
    sql: `WITH category_sales AS (
  SELECT
    COALESCE(p.product_category_name, 'uncategorized') AS category_name,
    ROUND(SUM(f.price), 2) AS total_category_revenue,
    COUNT(f.sales_key) AS total_items_sold,
    COUNT(DISTINCT f.order_id) AS distinct_orders,
    ROUND(AVG(f.price), 2) AS avg_item_price
  FROM \`cloudretail_dw.fact_sales\` f
  JOIN \`cloudretail_dw.dim_product\` p ON f.product_key = p.product_key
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
ORDER BY revenue_rank ASC;`,
    sampleColumns: ["revenue_rank", "category_name", "total_category_revenue", "total_items_sold", "distinct_orders", "avg_item_price", "pct_of_total_gmv"],
    sampleRows: [
      ["1", "beleza_saude", "$1,842,500.00", "14,820", "13,240", "$124.32", "12.41%"],
      ["2", "informatica_acessorios", "$1,698,400.50", "11,200", "10,150", "$151.64", "11.44%"],
      ["3", "cama_mesa_banho", "$1,450,200.00", "13,950", "11,820", "$103.95", "9.77%"],
      ["4", "relogios_presentes", "$1,385,120.00", "6,240", "5,980", "$221.97", "9.33%"],
      ["5", "esporte_lazer", "$1,120,400.00", "9,120", "8,450", "$122.85", "7.55%"],
      ["6", "moveis_decoracao", "$985,300.00", "7,450", "6,800", "$132.25", "6.64%"],
    ],
  },
  {
    id: "q3_cohort_retention",
    title: "3. Customer Cohort Retention (Monthly Cohorts)",
    category: "Cohort Analysis",
    description: "Tracks customer cohort size and retention behavior over 6 months from first purchase month.",
    sql: `WITH customer_first_purchase AS (
  SELECT
    c.customer_unique_id,
    DATE_TRUNC(MIN(f.purchase_date), MONTH) AS cohort_month
  FROM \`cloudretail_dw.fact_sales\` f
  JOIN \`cloudretail_dw.dim_customer\` c ON f.customer_key = c.customer_key
  GROUP BY c.customer_unique_id
),
customer_orders AS (
  SELECT
    c.customer_unique_id,
    DATE_TRUNC(f.purchase_date, MONTH) AS order_month
  FROM \`cloudretail_dw.fact_sales\` f
  JOIN \`cloudretail_dw.dim_customer\` c ON f.customer_key = c.customer_key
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
WHERE a.month_number BETWEEN 0 AND 4
ORDER BY a.cohort_month, a.month_number;`,
    sampleColumns: ["cohort_month", "cohort_size", "month_number", "active_customers", "retention_rate_pct"],
    sampleRows: [
      ["2023-01", "5,890", "0", "5,890", "100.00%"],
      ["2023-01", "5,890", "1", "342", "5.81%"],
      ["2023-01", "5,890", "2", "288", "4.89%"],
      ["2023-01", "5,890", "3", "245", "4.16%"],
      ["2023-02", "6,140", "0", "6,140", "100.00%"],
      ["2023-02", "6,140", "1", "390", "6.35%"],
    ],
  },
  {
    id: "q4_cumulative_daily",
    title: "4. Cumulative Running Total Revenue (Window Framing)",
    category: "Running Totals",
    description: "Computes daily revenue, cumulative running total (UNBOUNDED PRECEDING), and 7-day moving average.",
    sql: `WITH daily_sales AS (
  SELECT
    f.purchase_date,
    ROUND(SUM(f.price), 2) AS daily_revenue,
    COUNT(DISTINCT f.order_id) AS daily_orders
  FROM \`cloudretail_dw.fact_sales\` f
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
ORDER BY purchase_date DESC
LIMIT 10;`,
    sampleColumns: ["purchase_date", "daily_revenue", "daily_orders", "cumulative_running_revenue", "rolling_7d_avg_revenue"],
    sampleRows: [
      ["2024-02-28", "$46,850.20", "340", "$14,841,804.70", "$45,920.10"],
      ["2024-02-27", "$44,120.00", "318", "$14,794,954.50", "$45,610.40"],
      ["2024-02-26", "$45,390.80", "325", "$14,750,834.50", "$45,100.80"],
      ["2024-02-25", "$52,800.00", "380", "$14,705,443.70", "$44,890.00"],
      ["2024-02-24", "$51,450.50", "372", "$14,652,643.70", "$43,920.50"],
    ],
  },
  {
    id: "q5_state_aov",
    title: "5. AOV and Item Count per Order across States",
    category: "Geographical OLAP",
    description: "Assesses regional market performance, average basket size, and freight-to-price ratio by state.",
    sql: `WITH state_orders AS (
  SELECT
    c.customer_state,
    f.order_id,
    SUM(f.price) AS order_subtotal,
    SUM(f.freight_value) AS order_freight,
    COUNT(f.sales_key) AS items_in_order
  FROM \`cloudretail_dw.fact_sales\` f
  JOIN \`cloudretail_dw.dim_customer\` c ON f.customer_key = c.customer_key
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
ORDER BY total_state_revenue DESC;`,
    sampleColumns: ["customer_state", "total_orders", "avg_order_value", "avg_freight_per_order", "freight_to_price_ratio_pct", "avg_items_per_order", "total_state_revenue"],
    sampleRows: [
      ["SP", "42,850", "$135.20", "$15.40", "11.39%", "1.18", "$5,793,320.00"],
      ["RJ", "12,940", "$142.10", "$21.30", "14.99%", "1.15", "$1,838,774.00"],
      ["MG", "11,820", "$139.80", "$20.80", "14.88%", "1.16", "$1,652,436.00"],
      ["RS", "5,540", "$148.50", "$23.60", "15.89%", "1.17", "$822,690.00"],
      ["PR", "5,120", "$145.40", "$21.90", "15.06%", "1.14", "$744,448.00"],
    ],
  },
  {
    id: "q6_rfm_extraction",
    title: "6. RFM (Recency, Frequency, Monetary) Feature Extraction",
    category: "Feature Store SQL",
    description: "Generates baseline metrics and NTILE quintile scores consumed by K-Means clustering.",
    sql: `DECLARE reference_date DATE DEFAULT (
  SELECT DATE_ADD(MAX(purchase_date), INTERVAL 1 DAY) FROM \`cloudretail_dw.fact_sales\`
);

WITH customer_rfm_raw AS (
  SELECT
    c.customer_unique_id,
    c.customer_city,
    c.customer_state,
    DATE_DIFF(reference_date, MAX(f.purchase_date), DAY) AS recency_days,
    COUNT(DISTINCT f.order_id) AS frequency,
    ROUND(SUM(f.price), 2) AS monetary
  FROM \`cloudretail_dw.fact_sales\` f
  JOIN \`cloudretail_dw.dim_customer\` c ON f.customer_key = c.customer_key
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
    NTILE(5) OVER (ORDER BY recency_days DESC) AS r_score,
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
ORDER BY monetary DESC
LIMIT 6;`,
    sampleColumns: ["customer_unique_id", "customer_city", "customer_state", "recency_days", "frequency", "monetary", "r_score", "f_score", "m_score", "rfm_cell"],
    sampleRows: [
      ["u_8f1a92", "sao paulo", "SP", "14", "9", "$2,840.50", "5", "5", "5", "555"],
      ["u_3c4d5e", "curitiba", "PR", "18", "8", "$3,120.75", "5", "5", "5", "555"],
      ["u_9e2b10", "rio de janeiro", "RJ", "22", "7", "$2,150.00", "5", "5", "4", "554"],
      ["u_3f2e1d", "sao paulo", "SP", "12", "6", "$2,340.00", "5", "5", "4", "554"],
      ["u_8a7b9c", "santos", "SP", "28", "5", "$1,620.50", "4", "4", "4", "444"],
    ],
  },
  {
    id: "q7_delivery_rating",
    title: "7. Delivery Delay & Review Score Correlation by State",
    category: "Operational Quality",
    description: "Evaluates the direct empirical correlation between carrier delay days and customer satisfaction.",
    sql: `SELECT
  s.seller_state,
  COUNT(DISTINCT f.order_id) AS delivered_orders,
  ROUND(AVG(f.delivery_lead_time_days), 1) AS avg_lead_time_days,
  ROUND(AVG(f.delivery_delay_days), 1) AS avg_delay_days,
  ROUND(SAFE_DIVIDE(COUNTIF(f.is_delayed = TRUE), COUNT(*)) * 100, 2) AS delay_rate_pct,
  ROUND(AVG(f.review_score), 2) AS avg_customer_rating,
  ROUND(SAFE_DIVIDE(COUNTIF(f.review_score = 5), COUNT(*)) * 100, 2) AS five_star_pct,
  ROUND(SAFE_DIVIDE(COUNTIF(f.review_score = 1), COUNT(*)) * 100, 2) AS one_star_pct
FROM \`cloudretail_dw.fact_sales\` f
JOIN \`cloudretail_dw.dim_seller\` s ON f.seller_key = s.seller_key
WHERE f.delivery_lead_time_days IS NOT NULL
GROUP BY s.seller_state
HAVING delivered_orders >= 50
ORDER BY delivered_orders DESC;`,
    sampleColumns: ["seller_state", "delivered_orders", "avg_lead_time_days", "avg_delay_days", "delay_rate_pct", "avg_customer_rating", "five_star_pct", "one_star_pct"],
    sampleRows: [
      ["SP", "72,400", "10.4", "-11.2", "4.8%", "4.21", "62.4%", "8.2%"],
      ["PR", "8,920", "12.8", "-9.5", "6.2%", "4.15", "59.8%", "9.4%"],
      ["MG", "7,810", "12.1", "-10.1", "5.9%", "4.18", "61.0%", "8.9%"],
      ["SC", "4,250", "13.4", "-8.9", "7.1%", "4.08", "58.2%", "10.5%"],
      ["RJ", "3,110", "14.9", "-6.8", "9.4%", "3.92", "54.1%", "13.8%"],
    ],
  },
  {
    id: "q8_repeat_buyers",
    title: "8. Repeat Customer Rate and Share of Wallet",
    category: "Customer Lifetime Value",
    description: "Analyzes single vs multi-order buyer distribution and cumulative revenue contribution.",
    sql: `WITH customer_order_counts AS (
  SELECT
    c.customer_unique_id,
    COUNT(DISTINCT f.order_id) AS total_orders,
    SUM(f.price) AS total_spend
  FROM \`cloudretail_dw.fact_sales\` f
  JOIN \`cloudretail_dw.dim_customer\` c ON f.customer_key = c.customer_key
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
ORDER BY purchase_frequency_tier ASC;`,
    sampleColumns: ["purchase_frequency_tier", "total_customers", "pct_of_user_base", "total_tier_revenue", "pct_of_total_revenue", "avg_clv_per_tier"],
    sampleRows: [
      ["1_single_purchase", "77,028", "78.60%", "$8,905,082.82", "60.00%", "$115.61"],
      ["2_two_purchases", "14,700", "15.00%", "$2,671,524.84", "18.00%", "$181.74"],
      ["3_three_to_five_purchases", "5,292", "5.40%", "$1,930,000.00", "13.00%", "$364.70"],
      ["4_power_buyer_6_plus", "980", "1.00%", "$1,335,197.04", "9.00%", "$1,362.45"],
    ],
  },
];

export function SqlExplorerView() {
  const [selectedQuery, setSelectedQuery] = useState<QueryItem>(ANALYTICAL_QUERIES[0]);
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [executionStats, setExecutionStats] = useState<{ time: number; scanned: string } | null>({
    time: 142,
    scanned: "Cached (0 B billed)",
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedQuery.sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRun = () => {
    setIsRunning(true);
    setExecutionStats(null);
    setTimeout(() => {
      setIsRunning(false);
      setExecutionStats({
        time: Math.floor(Math.random() * 80) + 110,
        scanned: "14.2 MB processed",
      });
    }, 450);
  };

  return (
    <div className="space-y-6">
      {/* Query Selector Tabs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Database className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="font-semibold text-slate-900 dark:text-white text-base">
            BigQuery Star Schema Analytical Queries (Advanced SQL)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mt-3">
          {ANALYTICAL_QUERIES.map((q) => {
            const isSelected = selectedQuery.id === q.id;
            return (
              <button
                key={q.id}
                onClick={() => {
                  setSelectedQuery(q);
                  setExecutionStats({ time: 135, scanned: "Cached (0 B billed)" });
                }}
                className={`text-left p-2.5 rounded-lg border transition-all text-xs ${
                  isSelected
                    ? "border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold"
                    : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <div className="text-[10px] uppercase font-bold text-slate-400">{q.category}</div>
                <div className="mt-0.5 truncate">{q.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SQL Editor & Live Result Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-3">
          <div>
            <h4 className="font-bold text-slate-900 dark:text-white text-base">
              {selectedQuery.title}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">{selectedQuery.description}</p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied SQL" : "Copy SQL"}</span>
            </button>

            <button
              onClick={handleRun}
              disabled={isRunning}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isRunning ? "Executing..." : "Run Query"}</span>
            </button>
          </div>
        </div>

        {/* Code Block */}
        <div className="relative rounded-lg bg-slate-950 border border-slate-800 overflow-hidden text-xs">
          <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/80 border-b border-slate-800 text-[11px] text-slate-400">
            <span className="font-mono">warehouse/sql/05_analytical_queries.sql</span>
            <span>Dialect: GoogleSQL (BigQuery)</span>
          </div>
          <pre className="p-4 overflow-x-auto text-emerald-300 font-mono leading-relaxed text-[11px] max-h-64 scrollbar-thin">
            {selectedQuery.sql}
          </pre>
        </div>

        {/* Execution Stats */}
        {executionStats && (
          <div className="flex items-center justify-between text-xs px-3 py-2 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-lg text-emerald-700 dark:text-emerald-400">
            <span className="flex items-center">
              <Sparkles className="w-3.5 h-3.5 mr-1" />
              Query completed in <strong className="ml-1">{executionStats.time} ms</strong>
            </span>
            <span className="font-mono text-[11px]">{executionStats.scanned}</span>
          </div>
        )}

        {/* Live Formatted Result Table */}
        <div>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 block">
            Query Result Preview ({selectedQuery.sampleRows.length} rows)
          </span>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-medium border-b border-slate-200 dark:border-slate-700">
                <tr>
                  {selectedQuery.sampleColumns.map((col) => (
                    <th key={col} className="py-2 px-3 font-mono">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                {selectedQuery.sampleRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="py-2 px-3 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
