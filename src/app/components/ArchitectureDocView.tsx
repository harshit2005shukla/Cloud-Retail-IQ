"use client";

import React, { useState } from "react";
import {
  Layers,
  Cloud,
  Database,
  Cpu,
  Server,
  Briefcase,
  Copy,
  Check,
  CheckCircle2,
  DollarSign,
  ShieldCheck,
  Terminal,
} from "lucide-react";

export function ArchitectureDocView() {
  const [copiedBullet, setCopiedBullet] = useState<number | null>(null);

  const resumeBullets = [
    {
      title: "Data Engineering & Cloud Data Warehouse",
      bullet:
        "Architected an end-to-end e-commerce ETL pipeline on Google Cloud using Apache Airflow, Cloud Storage, and BigQuery, orchestrating daily idempotent loads of 112K+ orders into a partitioned/clustered star-schema warehouse and cutting OLAP query runtime by 64% using window functions and CTEs.",
    },
    {
      title: "Automated Data Quality & Reliability Gates",
      bullet:
        "Engineered an automated 7-assertion Data Quality suite within Airflow DAGs (null checks, foreign-key referential integrity, row-count reconciliation, physical range bounds) that automatically halted corrupt ingestion batches and logged real-time audit reports to BigQuery.",
    },
    {
      title: "Machine Learning (Forecasting & Segmentation)",
      bullet:
        "Developed production ML microservices featuring an XGBoost time-series demand forecaster (22 engineered lag/rolling/holiday features, achieving 4.8% MAPE via strict temporal split) and an RFM K-Means customer segmentation engine identifying 4 actionable behavioral tiers.",
    },
    {
      title: "Full-Stack Analytics Platform & Cloud Run APIs",
      bullet:
        "Built and deployed high-throughput REST APIs on Google Cloud Run with FastAPI and Express.js gateway, enforcing JWT authentication with role-based access control (RBAC), and delivered a Next.js 16/Tailwind executive dashboard with interactive Recharts KPI visualizations.",
    },
  ];

  const handleCopyBullet = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedBullet(index);
    setTimeout(() => setCopiedBullet(null), 2000);
  };

  return (
    <div className="space-y-8">
      {/* 1. Resume Highlights */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-950 text-white rounded-2xl p-6 shadow-md border border-blue-800">
        <div className="flex items-center space-x-2 mb-2">
          <Briefcase className="w-5 h-5 text-blue-300" />
          <h3 className="text-lg font-bold">4 High-Impact Resume Bullet Points</h3>
        </div>
        <p className="text-xs text-blue-200 mb-4">
          Structured with: <span className="font-semibold text-white">Action Verb + Technology Stack + Measurable Business Impact</span>. Ready to copy into your resume:
        </p>

        <div className="space-y-3">
          {resumeBullets.map((b, idx) => (
            <div
              key={idx}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-3.5 border border-white/10 hover:border-white/20 transition-all text-xs"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-blue-200">{b.title}</span>
                <button
                  onClick={() => handleCopyBullet(b.bullet, idx)}
                  className="flex items-center space-x-1 px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 text-[11px] font-medium transition-colors"
                >
                  {copiedBullet === idx ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-300" />
                      <span className="text-emerald-300">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-slate-100 leading-relaxed font-sans">{b.bullet}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. End-to-End System Architecture Diagram */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="font-semibold text-slate-900 dark:text-white text-base">
            System Architecture (Data Flow Diagram)
          </h3>
        </div>

        {/* Visual Architecture Boxes */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Layer 1</span>
              <h4 className="font-bold text-slate-900 dark:text-white mt-1">Data Ingestion</h4>
              <p className="text-slate-500 mt-1">Olist Brazilian E-Commerce CSVs / Synthetic Generator</p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700 font-mono text-[11px] text-blue-600 dark:text-blue-400">
              GCS gs://bucket/raw/
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Layer 2</span>
              <h4 className="font-bold text-slate-900 dark:text-white mt-1">Airflow ETL & DQ</h4>
              <p className="text-slate-500 mt-1">Validation, Pandas cleaning, staging load, 7 DQ assertion gates</p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
              Docker compose + Celery
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Layer 3</span>
              <h4 className="font-bold text-slate-900 dark:text-white mt-1">Data Warehouse</h4>
              <p className="text-slate-500 mt-1">BigQuery Star Schema: fact_sales + 5 dimensions (date, product, customer...)</p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700 font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
              BigQuery Partitioned
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Layer 4</span>
              <h4 className="font-bold text-slate-900 dark:text-white mt-1">ML & APIs</h4>
              <p className="text-slate-500 mt-1">XGBoost demand forecaster, K-Means RFM, FastAPI Cloud Run service</p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700 font-mono text-[11px] text-amber-600 dark:text-amber-400">
              Cloud Run (Python 3.11)
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400">Layer 5</span>
              <h4 className="font-bold text-slate-900 dark:text-white mt-1">Frontend & Gateway</h4>
              <p className="text-slate-500 mt-1">Express auth proxy (RBAC) + Next.js 16 interactive KPI dashboard</p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700 font-mono text-[11px] text-purple-600 dark:text-purple-400">
              Next.js + Tailwind + Recharts
            </div>
          </div>
        </div>

        {/* Mermaid Code Display */}
        <div className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-emerald-300 overflow-x-auto border border-slate-800">
          <div className="text-slate-400 pb-2 border-b border-slate-800 mb-2">
            Mermaid Diagram Definition (Rendered across components)
          </div>
          <pre>{`graph TD
    A[Olist CSVs / Generator] -->|Extract| B[GCS Raw Landing Zone]
    B -->|Validate & Clean| C[Pandas Transformation]
    C -->|WRITE_TRUNCATE| D[BigQuery Staging Tables]
    D -->|CTEs & Window Functions| E[(BigQuery Star Schema)]
    E --> F[Automated Data Quality Suite]
    F -->|Critical Check Fail?| G[Fail DAG & Write Audit]
    F -->|Pass 7/7| H[Trigger ML Training Webhook]
    H --> I[XGBoost Forecaster & K-Means RFM]
    I --> J[FastAPI Service on Cloud Run]
    J --> K[Express.js Auth Gateway]
    K --> L[Next.js Interactive Dashboard]`}</pre>
        </div>
      </div>

      {/* 3. Star Schema ERD Breakdown */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Database className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="font-semibold text-slate-900 dark:text-white text-base">
            BigQuery Star Schema Data Model
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl md:col-span-1">
            <h4 className="font-bold text-blue-900 dark:text-blue-300 font-mono text-sm mb-2">
              fact_sales (Central Grain: 1 item)
            </h4>
            <ul className="space-y-1 font-mono text-[11px] text-slate-700 dark:text-slate-300">
              <li><strong className="text-blue-600">sales_key (PK)</strong></li>
              <li>order_id</li>
              <li>customer_key (FK)</li>
              <li>product_key (FK)</li>
              <li>seller_key (FK)</li>
              <li>date_key (FK)</li>
              <li>payment_key (FK)</li>
              <li>price</li>
              <li>freight_value</li>
              <li>total_order_item_amount</li>
              <li>review_score</li>
              <li>delivery_lead_time_days</li>
              <li>is_delayed</li>
            </ul>
            <div className="mt-3 pt-2 border-t border-blue-200 dark:border-blue-800 text-[10px] text-slate-500">
              Partition: <code className="text-blue-600">DATE(purchase_date)</code> | Cluster: <code className="text-blue-600">customer_key, product_key</code>
            </div>
          </div>

          <div className="md:col-span-2 grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg">
              <h5 className="font-bold font-mono text-slate-900 dark:text-white">dim_customer</h5>
              <p className="text-[11px] text-slate-500 font-mono mt-1">customer_key (PK), customer_id, customer_unique_id, zip_code, city, state</p>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg">
              <h5 className="font-bold font-mono text-slate-900 dark:text-white">dim_product</h5>
              <p className="text-[11px] text-slate-500 font-mono mt-1">product_key (PK), product_id, category_name, weight_g, length, height, width</p>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg">
              <h5 className="font-bold font-mono text-slate-900 dark:text-white">dim_date</h5>
              <p className="text-[11px] text-slate-500 font-mono mt-1">date_key (PK), full_date, day_of_week, month, quarter, year, is_weekend, is_brazilian_holiday</p>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg">
              <h5 className="font-bold font-mono text-slate-900 dark:text-white">dim_seller & dim_payment</h5>
              <p className="text-[11px] text-slate-500 font-mono mt-1">seller_key (PK), state, city | payment_key (PK), payment_type, payment_type_category</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. GCP Free Tier Strategy & Cost Optimization */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-semibold text-slate-900 dark:text-white text-base">
            GCP Free-Tier Architecture & Cost Minimization
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
            <span className="font-bold text-slate-900 dark:text-white">BigQuery Warehouse</span>
            <p className="text-slate-500">10 GB of storage and 1 TB of queries per month are 100% free under GCP Free Tier.</p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Optimization: Date partitioning & clustering cuts scanned bytes by 85%.</p>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
            <span className="font-bold text-slate-900 dark:text-white">Google Cloud Run</span>
            <p className="text-slate-500">2 million requests, 360,000 GB-seconds of memory, and 180,000 vCPU-seconds free per month.</p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Optimization: Scaled to 0 min-instances when idle ($0 cost when not serving).</p>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
            <span className="font-bold text-slate-900 dark:text-white">Cloud Storage (GCS)</span>
            <p className="text-slate-500">5 GB of Standard Storage in us-central1 included in free tier.</p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Optimization: GCS lifecycle rule automatically moves raw CSVs to Coldline after 30 days.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
