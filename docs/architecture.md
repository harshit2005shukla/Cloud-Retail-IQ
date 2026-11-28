# CloudRetail IQ – Architecture Deep-Dive

## 1. System Overview

CloudRetail IQ is an enterprise-grade cloud data and analytics platform tailored for e-commerce. It unifies ingestion from operational sources, warehouse modeling in Google BigQuery, automated data quality gates in Apache Airflow, predictive ML serving via FastAPI on Cloud Run, and an executive Next.js KPI dashboard.

```mermaid
flowchart TD
    subgraph Ingestion["1. Ingestion & Landing"]
        A[Olist Brazilian E-Commerce CSVs / Synthetic Generator] --> B[GCS Raw Landing Zone gs://cloudretail-raw/YYYY/MM/DD/]
    end

    subgraph ETL["2. Orchestration & Validation (Airflow)"]
        B --> C[Validate Raw File Header & Dtypes]
        C --> D[Pandas Transformation & Cleaning]
        D --> E[BigQuery Staging Tables: stg_*]
        E --> F[Transform & Build Star Schema via CTEs]
        F --> G[7-Assertion Automated Data Quality Suite]
    end

    subgraph Warehouse["3. Enterprise Data Warehouse (BigQuery)"]
        F --> H[(fact_sales: Partitioned by date, Clustered by customer & product)]
        F --> I[(Dimensions: dim_customer, dim_product, dim_seller, dim_date, dim_payment)]
        G --> J[(dq_quality_reports Audit Log)]
    end

    subgraph ML["4. Machine Learning Pipeline"]
        H --> K[Feature Store: Lags, Rolling 7d/30d, Brazilian Holidays]
        K --> L[XGBoost Demand Forecaster: Temporal Split]
        H --> M[RFM Metric Extraction]
        M --> N[K-Means Customer Segmentation: k=4]
    end

    subgraph Serving["5. REST API & Cloud Run"]
        L --> O[FastAPI Microservice on Cloud Run]
        N --> O
        O --> P[Express.js Auth Gateway & RBAC Proxy]
    end

    subgraph UI["6. Analytics Dashboard"]
        P --> Q[Next.js 16 App Router + Tailwind CSS + Recharts]
        Q --> R[(PostgreSQL App DB: Users, Runs, Sessions via Drizzle ORM)]
    end
```

---

## 2. Database Architecture Justification: BigQuery vs. PostgreSQL

### BigQuery (OLAP Data Warehouse)
- **Role**: Stores high-volume historical transactions (100K+ order items), dimensional entities, and audit quality logs.
- **Why BigQuery?**: 
  - Columnar compression and distributed execution engines allow complex analytical aggregations (cohort retention, 12-month rolling trends, window framing) to execute in sub-second times over millions of records.
  - Native partitioning (`PARTITION BY purchase_date`) and clustering (`CLUSTER BY customer_key, product_key`) reduce query scanned bytes by over 80%, fitting comfortably within the GCP Free Tier (10 GB storage, 1 TB queries free per month).

### PostgreSQL with Drizzle ORM (Application Database)
- **Role**: Manages low-latency application state, user accounts, salted password hashes (`bcrypt`), role-based access control (`admin`, `analyst`), Airflow execution metadata, and real-time frontend session state.
- **Why Drizzle ORM from Next.js?**:
  - Zero-overhead TypeScript-native query builder with edge compatibility and exact type safety.
  - Instant server-side rendering (SSR) in Next.js Server Components with direct connection pooling via `node-postgres`.
  - Schema-as-code (`src/db/schema.ts`) enables versioned migrations and frictionless database pushes via `drizzle-kit`.

---

## 3. Data Warehouse Star Schema Design

The warehouse conforms to Ralph Kimball dimensional modeling principles:
- **Central Fact Table**: `fact_sales`
  - Grain: 1 record per order item purchase.
  - Surrogate Keys: `FARM_FINGERPRINT` 64-bit integer hashes for customer, product, seller, and date.
  - Degenerate Dimension: `order_id` preserved for order-level reconciliation.
- **Dimension Tables**:
  - `dim_customer`: Customer unique identifier, zip code, normalized city, Brazilian state (`SP`, `RJ`, `MG`, etc.).
  - `dim_product`: Product identifier, normalized category name, physical dimensions, weight in grams.
  - `dim_seller`: Seller identifier, municipality, state.
  - `dim_payment`: Payment method category (`card`, `voucher_banking`, `store_credit`).
  - `dim_date`: Complete calendar dimension spanning 2020 through 2026, flagged with day-of-week, quarter, weekend indicator, and Brazilian national statutory holidays.

---

## 4. Automated Data Quality Gate Architecture

Airflow runs 7 automated DQ assertions before notifying the downstream ML inference service:
1. **Null Checks**: Asserts 0 nulls on primary and foreign keys (`order_id`, `customer_key`, `product_key`).
2. **Duplicate Checks**: Verifies composite primary key uniqueness (`order_id`, `order_item_id`).
3. **Referential Integrity**: Verifies 100% of foreign keys in `fact_sales` link to existing entries in dimension tables.
4. **Physical Range Bounds**: Enforces `price > 0` and `freight_value >= 0`.
5. **Row-Count Conservation**: Staging row counts match warehouse fact rows within a 1.0% tolerance limit.
6. **Domain Enforcement**: Validates that statuses match approved lifecycle states.
7. **Reconciliation Audit**: Logs complete execution timestamps, total rows evaluated, failed records, and failure rates to `cloudretail_dw.dq_quality_reports`.
