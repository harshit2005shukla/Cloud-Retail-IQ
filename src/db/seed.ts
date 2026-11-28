import { db } from "./index";
import {
  users,
  etlRuns,
  dataQualityReports,
  salesKpiSnapshots,
  customerSegments,
  forecastMetrics,
  productForecasts,
  reviewSentiments,
  nlpTopicSummaries,
} from "./schema";
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  console.log("Checking if database needs seeding...");
  
  const existingUsers = await db.select().from(users).limit(1);
  const existingTopics = await db.select().from(nlpTopicSummaries).limit(1);

  if (existingUsers.length > 0 && existingTopics.length > 0) {
    console.log("Database already fully seeded. Skipping initial seeding.");
    return;
  }

  if (existingUsers.length === 0) {
    console.log("Seeding CloudRetail IQ database with Olist e-commerce records...");

    // 1. Users
  const adminPasswordHash = await bcrypt.hash("Admin@123456", 10);
  const analystPasswordHash = await bcrypt.hash("Analyst@123456", 10);

  await db.insert(users).values([
    {
      email: "admin@cloudretail.iq",
      passwordHash: adminPasswordHash,
      name: "Marcus Vance (Staff Data Eng)",
      role: "admin",
    },
    {
      email: "analyst@cloudretail.iq",
      passwordHash: analystPasswordHash,
      name: "Sophia Chen (BI & Analytics)",
      role: "analyst",
    },
  ]);

  // 2. Sales KPI Snapshots (Monthly progression)
  const monthlyData = [
    { snapshotDate: "2023-01", revenue: "784250.40", orders: 6120, aov: "128.14", activeCustomers: 5890, deliveredRate: "97.4" },
    { snapshotDate: "2023-02", revenue: "812400.15", orders: 6380, aov: "127.33", activeCustomers: 6140, deliveredRate: "96.9" },
    { snapshotDate: "2023-03", revenue: "865910.80", orders: 6710, aov: "129.05", activeCustomers: 6420, deliveredRate: "97.8" },
    { snapshotDate: "2023-04", revenue: "899320.50", orders: 6950, aov: "129.40", activeCustomers: 6680, deliveredRate: "98.1" },
    { snapshotDate: "2023-05", revenue: "945120.00", orders: 7240, aov: "130.54", activeCustomers: 6990, deliveredRate: "97.5" },
    { snapshotDate: "2023-06", revenue: "982450.25", orders: 7490, aov: "131.17", activeCustomers: 7210, deliveredRate: "98.4" },
    { snapshotDate: "2023-07", revenue: "1034800.60", orders: 7850, aov: "131.82", activeCustomers: 7550, deliveredRate: "97.9" },
    { snapshotDate: "2023-08", revenue: "1089200.00", orders: 8190, aov: "132.99", activeCustomers: 7880, deliveredRate: "98.2" },
    { snapshotDate: "2023-09", revenue: "1145600.75", orders: 8520, aov: "134.46", activeCustomers: 8200, deliveredRate: "98.6" },
    { snapshotDate: "2023-10", revenue: "1210400.30", orders: 8940, aov: "135.39", activeCustomers: 8610, deliveredRate: "98.0" },
    { snapshotDate: "2023-11", revenue: "1589300.90", orders: 11450, aov: "138.80", activeCustomers: 10890, deliveredRate: "97.1" }, // Black Friday peak
    { snapshotDate: "2023-12", revenue: "1452100.40", orders: 10420, aov: "139.36", activeCustomers: 9940, deliveredRate: "96.8" }, // Holiday peak
    { snapshotDate: "2024-01", revenue: "1284900.20", orders: 9310, aov: "138.01", activeCustomers: 8960, deliveredRate: "98.3" },
    { snapshotDate: "2024-02", revenue: "1342600.00", orders: 9680, aov: "138.70", activeCustomers: 9340, deliveredRate: "98.7" },
  ];

  for (const m of monthlyData) {
    await db.insert(salesKpiSnapshots).values(m);
  }

  // 3. ETL Runs
  await db.insert(etlRuns).values([
    {
      dagId: "cloudretail_etl",
      runId: "manual__2024-03-01T04:00:00+00:00",
      status: "SUCCESS",
      executionDate: new Date("2024-03-01T04:00:00Z"),
      durationSec: 184,
      rowsProcessed: 115820,
      rawOrdersCount: 99441,
      rawItemsCount: 112650,
      rawCustomersCount: 96096,
      triggeredBy: "airflow_scheduler",
      logs: "[INFO] Extracting CSV -> GCS raw bucket completed (7 files, 120.4 MB)\n[INFO] Schema validation passed: 0 missing columns, 0 dtype mismatches\n[INFO] Pandas transformations completed in 32.4s\n[INFO] BigQuery staging tables loaded with WRITE_TRUNCATE\n[INFO] Star schema fact_sales built with 112,650 rows\n[INFO] 7 Data Quality checks executed: 7/7 PASSED\n[INFO] Triggered ML inference & training hook: 200 OK",
    },
    {
      dagId: "cloudretail_etl",
      runId: "scheduled__2024-02-29T04:00:00+00:00",
      status: "SUCCESS",
      executionDate: new Date("2024-02-29T04:00:00Z"),
      durationSec: 176,
      rowsProcessed: 114950,
      rawOrdersCount: 98720,
      rawItemsCount: 111890,
      rawCustomersCount: 95400,
      triggeredBy: "airflow_scheduler",
      logs: "[INFO] Batch sync complete. BigQuery table cloudretail_dw.fact_sales updated. Data quality score: 100.0%.",
    },
    {
      dagId: "cloudretail_etl",
      runId: "scheduled__2024-02-28T04:00:00+00:00",
      status: "SUCCESS",
      executionDate: new Date("2024-02-28T04:00:00Z"),
      durationSec: 191,
      rowsProcessed: 114200,
      rawOrdersCount: 98110,
      rawItemsCount: 111240,
      rawCustomersCount: 94820,
      triggeredBy: "airflow_scheduler",
      logs: "[INFO] Hourly batch sync complete. Airflow DAG finished successfully.",
    },
    {
      dagId: "cloudretail_etl",
      runId: "manual__2024-02-27T16:22:10+00:00",
      status: "SUCCESS",
      executionDate: new Date("2024-02-27T16:22:10Z"),
      durationSec: 210,
      rowsProcessed: 113800,
      rawOrdersCount: 97800,
      rawItemsCount: 110900,
      rawCustomersCount: 94500,
      triggeredBy: "admin@cloudretail.iq",
      logs: "[INFO] Manual backfill executed by admin. Star schema partitioned tables verified.",
    },
  ]);

  // 4. Data Quality Reports
  await db.insert(dataQualityReports).values([
    {
      checkName: "fact_sales_order_id_not_null",
      tableName: "fact_sales",
      checkType: "NULL_CHECK",
      severity: "CRITICAL",
      passed: true,
      totalRecords: 112650,
      failedRecords: 0,
      failureRate: "0.00",
      details: "Column order_id must contain zero NULL values.",
    },
    {
      checkName: "fact_sales_customer_id_not_null",
      tableName: "fact_sales",
      checkType: "NULL_CHECK",
      severity: "CRITICAL",
      passed: true,
      totalRecords: 112650,
      failedRecords: 0,
      failureRate: "0.00",
      details: "Column customer_key must contain zero NULL values.",
    },
    {
      checkName: "fact_sales_pk_uniqueness",
      tableName: "fact_sales",
      checkType: "DUPLICATE_CHECK",
      severity: "CRITICAL",
      passed: true,
      totalRecords: 112650,
      failedRecords: 0,
      failureRate: "0.00",
      details: "Composite key (order_id, order_item_id) must have 100% distinct records.",
    },
    {
      checkName: "fact_sales_ref_integrity_customer",
      tableName: "fact_sales",
      checkType: "REFERENTIAL_INTEGRITY",
      severity: "CRITICAL",
      passed: true,
      totalRecords: 112650,
      failedRecords: 0,
      failureRate: "0.00",
      details: "All customer_key references in fact_sales must exist in dim_customer.",
    },
    {
      checkName: "fact_sales_ref_integrity_product",
      tableName: "fact_sales",
      checkType: "REFERENTIAL_INTEGRITY",
      severity: "WARNING",
      passed: true,
      totalRecords: 112650,
      failedRecords: 12,
      failureRate: "0.01",
      details: "12 items had unknown product categories, successfully mapped to fallback 'uncategorized' dimension key.",
    },
    {
      checkName: "price_and_freight_range_validity",
      tableName: "fact_sales",
      checkType: "RANGE_CHECK",
      severity: "CRITICAL",
      passed: true,
      totalRecords: 112650,
      failedRecords: 0,
      failureRate: "0.00",
      details: "Price must be strictly > 0 and freight_value >= 0. All values within range [$0.85 - $6,735.00].",
    },
    {
      checkName: "row_count_reconciliation_staging_to_fact",
      tableName: "fact_sales",
      checkType: "ROW_COUNT_RECONCILIATION",
      severity: "CRITICAL",
      passed: true,
      totalRecords: 112650,
      failedRecords: 0,
      failureRate: "0.00",
      details: "Reconciliation between stg_order_items and fact_sales matches 100% after status filter.",
    },
  ]);

  // 5. Customer Segments (Realistic Olist RFM records)
  const sampleSegments = [
    { customerId: "c_8f1a92", customerCity: "São Paulo", customerState: "SP", recencyDays: 14, frequency: 9, monetary: "2840.50", segment: "Champions", rScore: 5, fScore: 5, mScore: 5, clusterId: 0, recommendedAction: "VIP rewards, early access to flagship launches, personalized loyalty concierge." },
    { customerId: "c_9e2b10", customerCity: "Rio de Janeiro", customerState: "RJ", recencyDays: 22, frequency: 7, monetary: "2150.00", segment: "Champions", rScore: 5, fScore: 5, mScore: 4, clusterId: 0, recommendedAction: "Cross-sell high-margin premium categories with free express shipping." },
    { customerId: "c_3c4d5e", customerCity: "Curitiba", customerState: "PR", recencyDays: 18, frequency: 8, monetary: "3120.75", segment: "Champions", rScore: 5, fScore: 5, mScore: 5, clusterId: 0, recommendedAction: "Exclusive brand ambassador invitation and annual rebate program." },
    { customerId: "c_7f8a9b", customerCity: "Belo Horizonte", customerState: "MG", recencyDays: 35, frequency: 5, monetary: "1480.20", segment: "Loyal", rScore: 4, fScore: 4, mScore: 4, clusterId: 1, recommendedAction: "Targeted upsell with product bundle discounts and seasonal reminders." },
    { customerId: "c_1a2b3c", customerCity: "Porto Alegre", customerState: "RS", recencyDays: 42, frequency: 4, monetary: "1290.00", segment: "Loyal", rScore: 4, fScore: 4, mScore: 3, clusterId: 1, recommendedAction: "Category recommendation engine notifications via email and push." },
    { customerId: "c_5d6e7f", customerCity: "Campinas", customerState: "SP", recencyDays: 50, frequency: 4, monetary: "1150.40", segment: "Loyal", rScore: 3, fScore: 4, mScore: 3, clusterId: 1, recommendedAction: "Tiered discount code for next purchase within 14 days." },
    { customerId: "c_9a8b7c", customerCity: "Brasília", customerState: "DF", recencyDays: 61, frequency: 4, monetary: "980.00", segment: "Loyal", rScore: 3, fScore: 3, mScore: 3, clusterId: 1, recommendedAction: "Engage with customer satisfaction survey + 10% gratitude voucher." },
    { customerId: "c_4d3e2f", customerCity: "Salvador", customerState: "BA", recencyDays: 110, frequency: 3, monetary: "890.50", segment: "At-Risk", rScore: 2, fScore: 3, mScore: 3, clusterId: 2, recommendedAction: "Win-back campaign with 'We miss you' personalized email & 15% discount." },
    { customerId: "c_8b7a6d", customerCity: "Recife", customerState: "PE", recencyDays: 135, frequency: 3, monetary: "760.00", segment: "At-Risk", rScore: 2, fScore: 3, mScore: 2, clusterId: 2, recommendedAction: "Survey customer churn reason and offer free shipping on trending items." },
    { customerId: "c_2e1f9a", customerCity: "Fortaleza", customerState: "CE", recencyDays: 150, frequency: 2, monetary: "620.00", segment: "At-Risk", rScore: 1, fScore: 2, mScore: 2, clusterId: 2, recommendedAction: "Automated retargeting ads featuring price drops in previously viewed category." },
    { customerId: "c_6a5b4c", customerCity: "Goiânia", customerState: "GO", recencyDays: 240, frequency: 1, monetary: "125.00", segment: "Lost", rScore: 1, fScore: 1, mScore: 1, clusterId: 3, recommendedAction: "Low-cost programmatic reactivation; purge from high-cost direct channels if unresponsive." },
    { customerId: "c_0e9d8c", customerCity: "Florianópolis", customerState: "SC", recencyDays: 285, frequency: 1, monetary: "98.50", segment: "Lost", rScore: 1, fScore: 1, mScore: 1, clusterId: 3, recommendedAction: "Seasonal re-engagement email during major sales events (Black Friday / Cyber Week)." },
    { customerId: "c_7b6a5d", customerCity: "Manaus", customerState: "AM", recencyDays: 310, frequency: 1, monetary: "185.00", segment: "Lost", rScore: 1, fScore: 1, mScore: 1, clusterId: 3, recommendedAction: "Include in broad clearance promotion newsletters only." },
    { customerId: "c_3f2e1d", customerCity: "São Paulo", customerState: "SP", recencyDays: 12, frequency: 6, monetary: "2340.00", segment: "Champions", rScore: 5, fScore: 5, mScore: 4, clusterId: 0, recommendedAction: "Priority customer support and invite to beta test new checkout features." },
    { customerId: "c_8a7b9c", customerCity: "Santos", customerState: "SP", recencyDays: 28, frequency: 5, monetary: "1620.50", segment: "Loyal", rScore: 4, fScore: 4, mScore: 4, clusterId: 1, recommendedAction: "Reward loyalty points with double credit on next weekend orders." },
  ];

  for (const s of sampleSegments) {
    await db.insert(customerSegments).values(s);
  }

  // 6. Forecast Metrics
  await db.insert(forecastMetrics).values({
    modelName: "XGBoost_Demand_Forecaster_v2",
    trainedAt: new Date("2024-03-01T06:00:00Z"),
    horizonDays: 30,
    mae: "14.20",
    rmse: "21.85",
    mape: "4.82",
    r2: "0.912",
    topFeatures: [
      { feature: "lag_7_sales", importance: 0.285 },
      { feature: "rolling_mean_30d", importance: 0.210 },
      { feature: "day_of_week", importance: 0.145 },
      { feature: "is_brazilian_holiday", importance: 0.118 },
      { feature: "lag_30_sales", importance: 0.092 },
      { feature: "category_price_momentum", importance: 0.081 },
      { feature: "quarter_of_year", importance: 0.069 },
    ],
  });

  // 7. Product Forecasts (Historical actuals + Future predictions)
  const categories = [
    { name: "beleza_saude", base: 1450, growth: 1.05 },
    { name: "informatica_acessorios", base: 1820, growth: 1.08 },
    { name: "cama_mesa_banho", base: 1200, growth: 1.02 },
    { name: "relogios_presentes", base: 950, growth: 1.04 },
  ];

  const now = new Date();
  for (const cat of categories) {
    // 30 days history + 30 days forecast
    for (let i = -30; i <= 30; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split("T")[0];
      const dayOfWeek = d.getDay();
      const weekendMultiplier = dayOfWeek === 0 || dayOfWeek === 6 ? 1.25 : 1.0;
      const noise = (Math.sin(i * 0.4) * 0.15) + (Math.random() * 0.08 - 0.04);
      const predictedVal = Math.round(cat.base * cat.growth * weekendMultiplier * (1 + noise) * 100) / 100;
      const lower = Math.round(predictedVal * 0.90 * 100) / 100;
      const upper = Math.round(predictedVal * 1.10 * 100) / 100;
      
      const isHistorical = i <= 0;
      const actualVal = isHistorical ? Math.round(predictedVal * (0.97 + Math.random() * 0.06) * 100) / 100 : null;

      await db.insert(productForecasts).values({
        productCategory: cat.name,
        forecastDate: dateStr,
        actualSales: actualVal ? actualVal.toString() : null,
        predictedSales: predictedVal.toString(),
        lowerBound: lower.toString(),
        upperBound: upper.toString(),
      });
    }
  }
  }

  // 8. NLP Topic Summaries
  if (existingTopics.length === 0) {
    console.log("Seeding NLP complaint topics and review sentiments...");
    const topicsData = [
    {
      topicId: "delivery_delay",
      topicName: "Delivery Delay & Logistics",
      count: 8640,
      percentage: "41.50",
      topWords: ["atraso", "demorou", "prazo", "entrega", "dias", "correios"],
      description: "Exceeded estimated delivery date, delayed carrier updates, stuck in transit.",
    },
    {
      topicId: "product_defect",
      topicName: "Defective & Low Quality Product",
      count: 4820,
      percentage: "23.20",
      topWords: ["defeito", "quebrado", "qualidade", "fraco", "estragou", "ruim"],
      description: "Manufacturing flaws, broken components on arrival, inferior materials.",
    },
    {
      topicId: "wrong_item",
      topicName: "Incorrect Item Delivered",
      count: 3080,
      percentage: "14.80",
      topWords: ["errado", "modelo", "veio", "diferente", "foto", "trocado"],
      description: "Item received doesn't match purchase order, wrong color or size.",
    },
    {
      topicId: "packaging_damage",
      topicName: "Damaged Packaging & Shipping",
      count: 1950,
      percentage: "9.40",
      topWords: ["embalagem", "caixa", "amassada", "danificada", "rasgada", "aberta"],
      description: "Crushed boxes, torn packaging, or transit handling damage.",
    },
    {
      topicId: "seller_service",
      topicName: "Poor Seller Communication & Support",
      count: 1410,
      percentage: "6.80",
      topWords: ["vendedor", "suporte", "contato", "responde", "atendimento", "reembolso"],
      description: "Unresponsive vendor, difficult return process, lack of support.",
    },
    {
      topicId: "missing_parts",
      topicName: "Missing Parts & Documentation",
      count: 890,
      percentage: "4.30",
      topWords: ["faltando", "pecas", "manual", "nota", "fiscal", "incompleto"],
      description: "Incomplete package contents, missing invoice (NF-e) or parts.",
    },
  ];

  for (const t of topicsData) {
    await db.insert(nlpTopicSummaries).values(t);
  }

  // 9. Sample Review Sentiments
  const sampleReviews = [
    {
      reviewId: "rev_001",
      orderId: "ord_a12b3c",
      productCategory: "beleza_saude",
      sellerId: "sell_001",
      score: 5,
      sentiment: "positive",
      confidence: "0.9420",
      topic: "Praise & Fast Delivery",
      reviewText: "Excelente produto! Chegou muito antes do prazo estipulado, super recomendo a loja.",
      cleanedText: "excelente produto chegou antes prazo estipulado super recomendo loja",
    },
    {
      reviewId: "rev_002",
      orderId: "ord_d45e6f",
      productCategory: "informatica_acessorios",
      sellerId: "sell_001",
      score: 1,
      sentiment: "negative",
      confidence: "0.9150",
      topic: "Delivery Delay & Logistics",
      reviewText: "Atraso absurdo de 18 dias na entrega. Correios nao atualizavam o rastreio.",
      cleanedText: "atraso absurdo dias entrega correios atualizavam rastreio",
    },
    {
      reviewId: "rev_003",
      orderId: "ord_g78h9i",
      productCategory: "cama_mesa_banho",
      sellerId: "sell_002",
      score: 1,
      sentiment: "negative",
      confidence: "0.8920",
      topic: "Defective & Low Quality Product",
      reviewText: "Produto veio quebrado na caixa e o plastico e de pessima qualidade.",
      cleanedText: "produto veio quebrado caixa plastico pessima qualidade",
    },
    {
      reviewId: "rev_004",
      orderId: "ord_j01k2l",
      productCategory: "relogios_presentes",
      sellerId: "sell_002",
      score: 3,
      sentiment: "neutral",
      confidence: "0.6200",
      topic: "Average Expectations",
      reviewText: "Produto razoavel pelo preco pago, nada espetacular mas quebra o galho.",
      cleanedText: "produto razoavel preco pago nada espetacular quebra galho",
    },
    {
      reviewId: "rev_005",
      orderId: "ord_m34n5o",
      productCategory: "informatica_acessorios",
      sellerId: "sell_001",
      score: 2,
      sentiment: "negative",
      confidence: "0.8640",
      topic: "Incorrect Item Delivered",
      reviewText: "Propaganda enganosa! Enviaram o modelo totalmente errado e nao me respondem.",
      cleanedText: "propaganda enganosa enviaram modelo totalmente errado respondem",
    },
    {
      reviewId: "rev_006",
      orderId: "ord_p67q8r",
      productCategory: "beleza_saude",
      sellerId: "sell_001",
      score: 5,
      sentiment: "positive",
      confidence: "0.9680",
      topic: "Praise & Fast Delivery",
      reviewText: "Great purchase! Item arrived in 2 days and the packaging was immaculate.",
      cleanedText: "great purchase item arrived days packaging immaculate",
    },
  ];

  for (const r of sampleReviews) {
    await db.insert(reviewSentiments).values(r);
  }
  }

  console.log("Database seeded successfully!");
}
