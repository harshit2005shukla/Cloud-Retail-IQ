import { pgTable, text, serial, timestamp, integer, numeric, boolean, jsonb } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("analyst"), // 'admin' | 'analyst'
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const etlRuns = pgTable("etl_runs", {
  id: serial("id").primaryKey(),
  dagId: text("dag_id").notNull().default("cloudretail_etl"),
  runId: text("run_id").notNull(),
  status: text("status").notNull(), // 'SUCCESS' | 'RUNNING' | 'FAILED'
  executionDate: timestamp("execution_date").defaultNow().notNull(),
  durationSec: integer("duration_sec").notNull(),
  rowsProcessed: integer("rows_processed").notNull(),
  rawOrdersCount: integer("raw_orders_count").notNull(),
  rawItemsCount: integer("raw_items_count").notNull(),
  rawCustomersCount: integer("raw_customers_count").notNull(),
  triggeredBy: text("triggered_by").notNull().default("airflow_scheduler"),
  logs: text("logs").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const dataQualityReports = pgTable("data_quality_reports", {
  id: serial("id").primaryKey(),
  checkName: text("check_name").notNull(),
  tableName: text("table_name").notNull(),
  checkType: text("check_type").notNull(), // 'NULL_CHECK' | 'DUPLICATE_CHECK' | 'REFERENTIAL_INTEGRITY' | 'RANGE_CHECK' | 'ROW_COUNT_RECONCILIATION'
  severity: text("severity").notNull(), // 'CRITICAL' | 'WARNING'
  passed: boolean("passed").notNull(),
  totalRecords: integer("total_records").notNull(),
  failedRecords: integer("failed_records").notNull(),
  failureRate: numeric("failure_rate", { precision: 5, scale: 2 }).notNull(),
  details: text("details").notNull(),
  checkTimestamp: timestamp("check_timestamp").defaultNow().notNull(),
});

export const salesKpiSnapshots = pgTable("sales_kpi_snapshots", {
  id: serial("id").primaryKey(),
  snapshotDate: text("snapshot_date").notNull(),
  revenue: numeric("revenue", { precision: 12, scale: 2 }).notNull(),
  orders: integer("orders").notNull(),
  aov: numeric("aov", { precision: 8, scale: 2 }).notNull(),
  activeCustomers: integer("active_customers").notNull(),
  deliveredRate: numeric("delivered_rate", { precision: 5, scale: 2 }).notNull(),
});

export const customerSegments = pgTable("customer_segments", {
  id: serial("id").primaryKey(),
  customerId: text("customer_id").notNull().unique(),
  customerCity: text("customer_city").notNull(),
  customerState: text("customer_state").notNull(),
  recencyDays: integer("recency_days").notNull(),
  frequency: integer("frequency").notNull(),
  monetary: numeric("monetary", { precision: 10, scale: 2 }).notNull(),
  segment: text("segment").notNull(), // 'Champions' | 'Loyal' | 'At-Risk' | 'Lost'
  rScore: integer("r_score").notNull(),
  fScore: integer("f_score").notNull(),
  mScore: integer("m_score").notNull(),
  clusterId: integer("cluster_id").notNull(),
  recommendedAction: text("recommended_action").notNull(),
});

export const forecastMetrics = pgTable("forecast_metrics", {
  id: serial("id").primaryKey(),
  modelName: text("model_name").notNull(),
  trainedAt: timestamp("trained_at").defaultNow().notNull(),
  horizonDays: integer("horizon_days").notNull(),
  mae: numeric("mae", { precision: 8, scale: 2 }).notNull(),
  rmse: numeric("rmse", { precision: 8, scale: 2 }).notNull(),
  mape: numeric("mape", { precision: 5, scale: 2 }).notNull(),
  r2: numeric("r2", { precision: 5, scale: 3 }).notNull(),
  topFeatures: jsonb("top_features").notNull(),
});

export const productForecasts = pgTable("product_forecasts", {
  id: serial("id").primaryKey(),
  productCategory: text("product_category").notNull(),
  forecastDate: text("forecast_date").notNull(),
  actualSales: numeric("actual_sales", { precision: 10, scale: 2 }),
  predictedSales: numeric("predicted_sales", { precision: 10, scale: 2 }).notNull(),
  lowerBound: numeric("lower_bound", { precision: 10, scale: 2 }).notNull(),
  upperBound: numeric("upper_bound", { precision: 10, scale: 2 }).notNull(),
});

export const reviewSentiments = pgTable("review_sentiments", {
  id: serial("id").primaryKey(),
  reviewId: text("review_id").notNull(),
  orderId: text("order_id").notNull(),
  productCategory: text("product_category").notNull(),
  sellerId: text("seller_id").notNull(),
  score: integer("score").notNull(),
  sentiment: text("sentiment").notNull(), // 'positive' | 'neutral' | 'negative'
  confidence: numeric("confidence", { precision: 5, scale: 4 }).notNull(),
  topic: text("topic").notNull(),
  reviewText: text("review_text").notNull(),
  cleanedText: text("cleaned_text").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const nlpTopicSummaries = pgTable("nlp_topic_summaries", {
  id: serial("id").primaryKey(),
  topicId: text("topic_id").notNull().unique(),
  topicName: text("topic_name").notNull(),
  count: integer("count").notNull(),
  percentage: numeric("percentage", { precision: 5, scale: 2 }).notNull(),
  topWords: jsonb("top_words").notNull(),
  description: text("description").notNull(),
});
