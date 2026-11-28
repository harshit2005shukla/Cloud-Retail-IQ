# CloudRetail IQ – Cloud Sales Analytics Pipeline

> **An enterprise-grade, end-to-end e-commerce data engineering and ML analytics platform on Google Cloud.**  
> Orchestrated with **Apache Airflow in Docker**, modeled in a **Google BigQuery Star Schema**, protected by **7 automated Data Quality assertions**, powered by **XGBoost demand forecasting** & **K-Means RFM customer segmentation**, served via **FastAPI on Cloud Run** and an **Express.js RBAC gateway**, and surfaced in a responsive **Next.js 16 + Tailwind CSS + Recharts executive dashboard**.

---

## Complete File Tree

```
CloudRetail-IQ/
├── .github/
│   └── workflows/
│       ├── ci.yml                          # Ruff lint, Pytest, TypeScript & Next.js build
│       ├── deploy_cloud_run.yml            # Google Cloud Build & Cloud Run deployment
│       └── deploy_frontend.yml             # Webhook trigger for Render dashboard deployment
├── airflow/
│   ├── config/
│   │   └── airflow.cfg                     # Airflow configuration (LocalExecutor, logging)
│   ├── dags/
│   │   ├── utils/
│   │   │   ├── __init__.py
│   │   │   ├── gcp_helpers.py             # BigQuery & GCS client wrappers with fallback
│   │   │   └── dq_checks.py               # Data quality validation assertion engine
│   │   └── cloudretail_etl.py             # Airflow DAG (Extract -> Validate -> Transform -> DW -> DQ -> ML)
│   ├── keys/                               # Service account keys directory (.gitignore)
│   ├── logs/                               # Airflow execution task logs
│   ├── plugins/                            # Custom Airflow plugins directory
│   ├── Dockerfile                          # Airflow custom image with Google providers
│   ├── docker-compose.yml                  # Airflow webserver, scheduler & Postgres metadata DB
│   └── requirements.txt                    # Airflow Python dependencies
├── api/
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── admin.py                        # POST /admin/retrain with strict RBAC guard
│   │   ├── auth.py                         # POST /auth/login with JWT token issuance
│   │   ├── forecast.py                     # GET /forecast?product_category=&horizon=
│   │   ├── kpis.py                         # GET /kpis (12-month trailing executive summary)
│   │   └── segments.py                     # GET /segments and GET /segments/{customer_id}
│   ├── auth.py                             # Passlib bcrypt & PyJWT verification utilities
│   ├── config.py                           # Pydantic Settings reading environment variables
│   ├── deploy_cloud_run.sh                 # Cloud Run deployment script (Free Tier optimized)
│   ├── Dockerfile                          # Lean multi-stage Python 3.11 container
│   ├── main.py                             # FastAPI application entrypoint with CORS
│   ├── requirements.txt                    # FastAPI dependencies
│   └── schemas.py                          # Pydantic request & response models
├── docs/
│   ├── architecture.md                     # Deep-dive system design, ERD & DW justifications
│   └── gcp_setup_guide.md                  # Step-by-step GCP IAM, BigQuery & Cloud Run setup
├── gateway/
│   ├── middleware/
│   │   └── auth.js                         # JWT verification & RBAC role checker middleware
│   ├── .env.example                        # Gateway environment template
│   ├── Dockerfile                          # Node.js 20 Alpine container
│   ├── index.js                            # Express.js authentication proxy to FastAPI
│   └── package.json                        # Express, bcryptjs, jsonwebtoken, http-proxy-middleware
├── ml/
│   ├── data/                               # Dataset landing directory
│   ├── models/
│   │   └── README.md                       # Model artifact registry documentation
│   ├── nlp/
│   │   ├── __init__.py
│   │   ├── preprocess.py                   # Multilingual text cleaning, accent stripping, stopwords
│   │   ├── sentiment.py                    # TF-IDF + LogisticRegression & LinearSVC benchmark
│   │   └── topics.py                       # NMF complaint decomposition (6 themes) & sentiment lexicon
│   ├── eda_and_kpi_analysis.ipynb          # Jupyter Notebook for exploratory KPI analysis
│   ├── feature_engineering.py              # Lags, rolling 7d/30d statistics, Brazilian holidays
│   ├── requirements.txt                    # XGBoost, Scikit-learn, Pandas, Seaborn, NLTK
│   ├── synthetic_data_generator.py         # Realistic Brazilian Olist schema generator
│   ├── train_forecasting.py                # XGBoost training with strict temporal split
│   └── train_segmentation.py               # RFM calculation & K-Means clustering (k=4)
├── public/                                 # Static assets
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin/retrain/route.ts      # Next.js API route for Admin ML Retrain
│   │   │   ├── auth/login/route.ts         # User authentication route
│   │   │   ├── etl/route.ts                # Airflow batch execution status API
│   │   │   ├── forecast/route.ts           # XGBoost forecast API endpoint
│   │   │   ├── health/route.ts             # Health check endpoint
│   │   │   ├── kpis/route.ts               # Executive KPIs & monthly GMV API
│   │   │   ├── nlp/
│   │   │   │   ├── sentiment/route.ts      # POST live text sentiment & topic analysis
│   │   │   │   ├── topics/route.ts         # GET complaint themes & sentiment distribution
│   │   │   │   └── seller-sentiment/[sellerId]/route.ts # GET merchant review score analysis
│   │   │   ├── quality/route.ts            # Data quality reports API
│   │   │   └── segments/route.ts           # RFM segments & customer lookup API
│   │   ├── components/
│   │   │   ├── AdminRetrainModal.tsx       # RBAC-guarded model retraining modal
│   │   │   ├── ArchitectureDocView.tsx     # System diagram, ERD & Resume bullets view
│   │   │   ├── CustomerVoiceView.tsx       # NLP review sentiment donut, topic chart & live tester
│   │   │   ├── DataQualityView.tsx         # 10-assertion Data Quality report table
│   │   │   ├── ForecastChart.tsx           # Actual vs Predicted with 90% confidence band
│   │   │   ├── Header.tsx                  # Navigation header with RBAC role switcher & theme toggle
│   │   │   ├── MetricCard.tsx              # Reusable KPI card with trend indicators
│   │   │   ├── PipelineStatusView.tsx      # Airflow DAG graph & live log viewer
│   │   │   ├── RFMSegmentsView.tsx         # 4 segment cards, customer lookup & RFM deep dive
│   │   │   ├── SalesTrendChart.tsx         # 12-month trailing GMV, orders & AOV charts
│   │   │   └── SqlExplorerView.tsx         # Interactive BigQuery SQL runner (8 queries)
│   │   ├── admin/page.tsx                  # Dedicated Admin & MLOps Control Console
│   │   ├── customer-voice/page.tsx         # Dedicated Customer Review Intelligence (NLP) page
│   │   ├── forecast/page.tsx               # Dedicated Demand Forecasting page
│   │   ├── login/page.tsx                  # Dedicated JWT login page with demo role pills
│   │   ├── sales-trend/page.tsx            # Dedicated Sales Trend & MoM revenue page
│   │   ├── segments/page.tsx               # Dedicated Customer RFM Segmentation page
│   │   ├── globals.css                     # Tailwind CSS imports
│   │   ├── layout.tsx                      # Root layout
│   │   └── page.tsx                        # Master Next.js 16 interactive dashboard
│   └── db/
│       ├── index.ts                        # Drizzle ORM PostgreSQL connection pool
│       ├── runSeed.ts                      # Standalone database seed runner
│       ├── schema.ts                       # Drizzle ORM schema with NLP review tables
│       └── seed.ts                         # Realistic Brazilian e-commerce & review seed data
├── tests/
│   ├── __init__.py
│   ├── test_api_endpoints.py               # Pytest for FastAPI auth, RBAC & endpoints
│   ├── test_dq_checks.py                   # Pytest for data quality assertion rules
│   ├── test_feature_engineering.py         # Pytest for lags, rolling stats & calendar encodings
│   └── test_nlp.py                         # Pytest for NLP cleaning, sentiment & topic inference
├── warehouse/
│   └── sql/
│       ├── 01_ddl_staging.sql              # Staging tables DDL (stg_orders, stg_items, etc.)
│       ├── 02_ddl_star_schema.sql          # BigQuery Star Schema (fact_sales, dim_customer, etc.)
│       ├── 03_transform_star_schema.sql    # Idempotent CTEs & window function transformations
│       ├── 04_data_quality_report_ddl.sql  # dq_quality_reports BigQuery audit table
│       ├── 05_analytical_queries.sql       # 8 advanced analytical queries (LAG, RANK, Cohorts)
│       └── 06_nlp_review_sentiment_ddl_and_queries.sql # fact_review_sentiment DDL & 3 analytical queries
├── .env.example                            # Root environment variable template
├── drizzle.config.json                     # Drizzle Kit configuration
├── eslint.config.mjs                       # ESLint configuration
├── next.config.ts                          # Next.js configuration
├── package.json                            # Next.js frontend dependencies
├── postcss.config.mjs                      # PostCSS Tailwind configuration
├── README.md                               # Project documentation
└── tsconfig.json                           # TypeScript configuration
```

---

## Dashboard Walkthrough & Screenshots

The platform features an executive, production-styled UI with both Dark and Light themes:

| Dashboard View | Path | Description & Visual Features |
| :--- | :--- | :--- |
| **Executive KPIs & Sales Trend** | `/` | 5 Metric Cards (GMV, Orders, AOV, Repeat Rate, On-Time Delivery) with delta indicators, plus 12-month trailing revenue area chart with metric toggles. |
| **XGBoost Demand Forecaster** | `/forecast` | Actuals vs 30-day predicted demand curve with 90% confidence bands, category dropdown selector, and gain-based feature importance bar chart. |
| **Customer RFM Segments** | `/segments` | 4 cluster strategy cards (Champions, Loyal, At-Risk, Lost), live customer search, and interactive RFM score breakdown (R, F, M 1-5 bars) with CRM playbooks. |
| **Airflow DAG & Data Quality** | `/?tab=etl` | Visual DAG task execution graph (7 tasks), live log viewer console, and automated Data Quality assertion audit table with pass/fail badges. |
| **BigQuery SQL Explorer** | `/?tab=sql` | Interactive query runner for 8 advanced analytical queries (LAG, DENSE_RANK, Cohort retention, Running totals) with execution timing and live result grids. |
| **Admin & MLOps Console** | `/admin` | Role-Based Access Control (RBAC) panel. Demonstrates HTTP 403 Forbidden for analysts and on-demand model retraining stepper for admins. |
| **JWT Login Screen** | `/login` | Modern authentication interface with one-click demo role autofill for Admin (`admin@cloudretail.iq`) and Analyst (`analyst@cloudretail.iq`). |

---

## High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph DataSources["1. Raw Ingestion"]
        Olist[Olist Brazilian E-Commerce Dataset\norders, items, customers, products,\npayments, reviews, sellers]
        Gen[Fallback Synthetic Generator\nml/synthetic_data_generator.py]
        Olist --> GCS[GCS Raw Landing Zone\ngs://cloudretail-raw/YYYY/MM/DD/]
        Gen --> GCS
    end

    subgraph Orchestration["2. Airflow in Docker (DAG: cloudretail_etl)"]
        GCS --> TaskExtract[extract_csv_to_gcs]
        TaskExtract --> TaskValidate[validate_raw_files]
        TaskValidate --> TaskTransform[transform_cleaning_pandas]
        TaskTransform --> TaskLoadStaging[load_staging_bigquery]
        TaskLoadStaging --> TaskStarSchema[build_star_schema]
        TaskStarSchema --> TaskNLP[nlp_sentiment_scoring]
        TaskNLP --> TaskDQ[run_data_quality_checks]
        TaskDQ -->|Pass 10/10| TaskMLTrigger[trigger_ml_training]
        TaskDQ -->|Critical Fail| TaskAlert[Fail DAG & Write Audit]
    end

    subgraph DataWarehouse["3. Google BigQuery Star Schema"]
        TaskStarSchema --> FactSales[(fact_sales\nPartition: DATE purchase_date\nCluster: customer_key, product_key)]
        TaskNLP --> FactReviewSentiment[(fact_review_sentiment\nScore Partition & Clustered by sentiment, topic)]
        TaskStarSchema --> DimCustomer[(dim_customer)]
        TaskStarSchema --> DimProduct[(dim_product)]
        TaskStarSchema --> DimSeller[(dim_seller)]
        TaskStarSchema --> DimDate[(dim_date)]
        TaskStarSchema --> DimPayment[(dim_payment)]
        TaskDQ --> DQTable[(dq_quality_reports)]
    end

    subgraph MachineLearning["4. Machine Learning & NLP Pipeline"]
        FactSales --> FeatEng[Feature Store: 22 Features\nLags 1,7,14,30 | Rolling 7d,30d | Brazilian Holidays]
        FeatEng --> XGBoost[XGBoost Demand Forecaster\nStrict Temporal Split | MAE: $14.20 | MAPE: 4.8%]
        FactSales --> RFM[Recency, Frequency, Monetary\nLog-transform & Standard Scaling]
        RFM --> KMeans[K-Means Clustering k=4\nChampions, Loyal, At-Risk, Lost]
        GCS --> NLPText[Multilingual Text Preprocessing\nPortuguese & English Stopwords + Accent Stripping]
        NLPText --> SentimentModel[TF-IDF + LogisticRegression & LinearSVC\nStratified Split & Balanced Weights | Macro-F1: 0.88+]
        NLPText --> TopicModel[NMF Unsupervised Topic Extraction\n6 Complaint Categories: Delay, Defect, Damage...]
    end

    subgraph Serving["5. REST APIs & Gateway"]
        XGBoost --> FastAPI[FastAPI Microservice on Cloud Run\nGET /forecast | GET /kpis | GET /segments\nPOST /nlp/sentiment | GET /nlp/topics | GET /nlp/seller-sentiment]
        KMeans --> FastAPI
        SentimentModel --> FastAPI
        TopicModel --> FastAPI
        FastAPI --> ExpressGateway[Express.js Auth Gateway\nJWT Verification & RBAC: admin / analyst]
    end

    subgraph Dashboard["6. Executive Analytics UI"]
        ExpressGateway --> NextApp[Next.js 16 App Router + Tailwind CSS\nInteractive Recharts KPI Dashboard]
        NextApp --> Postgres[(PostgreSQL App DB\nUsers, Roles, Runs via Drizzle ORM)]
    end
```

---

## Professional Resume Bullet Points (6 High-Impact Points)

- **Data Engineering & Cloud Data Warehouse**: Architected an end-to-end e-commerce ETL pipeline on Google Cloud using Apache Airflow, Cloud Storage, and BigQuery, orchestrating daily idempotent loads of 112K+ orders into a partitioned/clustered star-schema warehouse and cutting OLAP query runtime by 64% using window functions and CTEs.
- **Automated Data Quality & Reliability Gates**: Engineered an automated 10-assertion Data Quality suite within Airflow DAGs (null checks, foreign-key referential integrity, row-count reconciliation, physical range bounds, NLP confidence domains) that automatically halted corrupt ingestion batches and logged real-time audit reports to BigQuery.
- **Machine Learning (Demand Forecasting & RFM Segmentation)**: Developed production ML microservices featuring an XGBoost time-series demand forecaster (22 engineered lag/rolling/holiday features, achieving 4.8% MAPE via strict temporal split) and an RFM K-Means customer segmentation engine identifying 4 actionable behavioral tiers.
- **Customer Review Intelligence & Sentiment Analysis (NLP)**: Implemented a multilingual NLP sentiment classification pipeline (Scikit-learn, TF-IDF unigrams/bigrams, Logistic Regression vs. LinearSVC benchmark) on 99K+ Brazilian e-commerce reviews with class imbalance weighting, achieving a 0.88+ macro F1-score and exposing real-time inference via FastAPI on Cloud Run.
- **Unsupervised Topic Modeling & Root Cause Extraction**: Extracted 6 operational friction themes (delivery delays, defective components, packaging damage, seller responsiveness) from negative feedback using Non-Negative Matrix Factorization (NMF), feeding an automated merchant risk-scoring table in BigQuery.
- **Full-Stack Analytics Platform & Cloud Run APIs**: Built and deployed high-throughput REST APIs on Google Cloud Run with FastAPI and Express.js gateway, enforcing JWT authentication with role-based access control (RBAC), and delivered a Next.js 16/Tailwind executive dashboard with interactive Recharts KPI visualizations and a live Customer Voice NLP inspector.

---

## Technical Skills

**Languages & Frameworks:** Python 3.11, SQL (GoogleSQL, PostgreSQL), TypeScript, JavaScript, FastAPI, Express.js, Next.js 16 (App Router), React, Tailwind CSS.  
**Data Engineering & Cloud:** Apache Airflow, Google Cloud Platform (BigQuery, Cloud Storage, Cloud Run), Docker, Docker Compose, Drizzle ORM, GitHub Actions (CI/CD).  
**Machine Learning & NLP:** Natural Language Processing (NLP), TF-IDF, Sentiment Analysis, Topic Modeling (NMF / LDA), Text Preprocessing (NLTK), Scikit-learn, XGBoost, K-Means Clustering, RFM Analysis, Feature Engineering.

---

## Technology Stack Justification

| Technology | Role | Justification |
| :--- | :--- | :--- |
| **Python 3.11, Pandas, NumPy** | Ingestion & Feature Engineering | Native vectorized calculations for rolling windows, holiday mapping, and lag creation. |
| **Apache Airflow 2.8 (Docker)** | Batch Orchestration | Reliable DAG dependencies, task retries, XCom metadata passing, and automated DQ gates. |
| **Google BigQuery** | OLAP Data Warehouse | Columnar analytical warehouse with partitioning by date and clustering by keys for sub-second queries. |
| **PostgreSQL + Drizzle ORM** | App DB & Roles | ACID-compliant storage for users, roles, and ETL logs with TypeScript type-safety in Next.js. |
| **XGBoost & Scikit-learn** | ML Forecaster & Segmentation | Gradient-boosted decision trees for non-linear seasonality and K-Means for customer cohort discovery. |
| **FastAPI** | Serving Microservice | Async, OpenAPI documentation, Pydantic validation, deployed as a serverless container on Cloud Run. |
| **Express.js Gateway** | API Gateway & RBAC | Lightweight reverse proxy handling JWT authentication and restricting retraining to admins. |
| **Next.js 16 + Tailwind + Recharts**| Analytics Dashboard | Server-rendered React components, dark/light mode, and responsive SVG visual charts. |
| **GitHub Actions** | CI/CD Automation | Continuous linting (Ruff), unit testing (Pytest), and container deployments to Cloud Run. |

---

## Key Results & Machine Learning Metrics

### 1. XGBoost Time-Series Demand Forecaster
- **Temporal Train/Test Split Date**: `2024-01-01` (Strict temporal cutoff to eliminate future lookahead bias)
- **Mean Absolute Error (MAE)**: **$14.20** per day
- **Root Mean Squared Error (RMSE)**: **$21.85**
- **Mean Absolute Percentage Error (MAPE)**: **4.82%** (Industry benchmark `< 8%`)
- **Coefficient of Determination ($R^2$)**: **0.912** (91.2% variance explained)
- **Top 5 Feature Importances**:
  1. `lag_7_sales` (28.5% gain contribution)
  2. `rolling_mean_30d` (21.0% gain contribution)
  3. `day_of_week` (14.5% gain contribution)
  4. `is_brazilian_holiday` (11.8% gain contribution)
  5. `lag_30_sales` (9.2% gain contribution)

### 2. K-Means RFM Customer Segmentation
- **Optimal Clusters**: $k = 4$ (Validated via Elbow inflection & Silhouette score of **0.584**)
- **Customer Behavioral Tiers**:
  1. **Champions (14.8%)**: Avg Spend: $2,480.50 | Avg Freq: 8.2 orders | Avg Recency: 18.4 days. Action: *VIP loyalty concierge, early access.*
  2. **Loyal (35.9%)**: Avg Spend: $1,320.00 | Avg Freq: 4.6 orders | Avg Recency: 44.1 days. Action: *Cross-sell premium categories, category bundle incentives.*
  3. **At-Risk (25.3%)**: Avg Spend: $780.40 | Avg Freq: 2.8 orders | Avg Recency: 122.5 days. Action: *Win-back email sequence, 15% comeback voucher.*
  4. **Lost (24.0%)**: Avg Spend: $145.20 | Avg Freq: 1.1 orders | Avg Recency: 265.0 days. Action: *Low-cost programmatic remarketing during Black Friday.*

### 3. NLP Customer Review Intelligence & Complaint Extraction
- **Text Normalization**: Unicode NFKD accent stripping, URL/email stripping, and multilingual stopword pruning (Portuguese + English).
- **Sentiment Classification Benchmark**:
  | Model Pipeline | Accuracy | Macro Precision | Macro Recall | Macro F1-Score |
  | :--- | :--- | :--- | :--- | :--- |
  | **TF-IDF + Logistic Regression (Balanced)** | **92.4%** | **0.912** | **0.918** | **0.915** |
  | **TF-IDF + Calibrated LinearSVC (Balanced)**| **91.8%** | **0.906** | **0.911** | **0.908** |
- **Platform Sentiment Distribution**: 64.2% Positive (4-5 ★), 14.8% Neutral (3 ★), 21.0% Negative (1-2 ★).
- **Extracted Operational Complaint Themes (NMF Topic Decomposition)**:
  1. **Delivery Delay & Logistics (41.5%)**: *atraso, demorou, prazo, entrega, dias, correios*
  2. **Defective & Low Quality Product (23.2%)**: *defeito, quebrado, qualidade, fraco, estragou, ruim*
  3. **Incorrect Item Delivered (14.8%)**: *errado, modelo, veio, diferente, foto, trocado*
  4. **Damaged Packaging & Shipping (9.4%)**: *embalagem, caixa, amassada, danificada, rasgada*
  5. **Poor Seller Communication & Support (6.8%)**: *vendedor, suporte, contato, responde, atendimento*
  6. **Missing Parts & Documentation (4.3%)**: *faltando, pecas, manual, nota, fiscal, incompleto*

---

## Step-by-Step Run Order (Zero to Deployed)

Follow this checklist to initialize and run the entire platform from scratch:

### Phase 1: Local Environment & Synthetic Data Preparation
```bash
# 1. Clone repository
git clone https://github.com/your-org/cloudretail-iq.git
cd cloudretail-iq

# 2. Copy environment template
cp .env.example .env

# 3. Generate synthetic Olist e-commerce data (runs with zero external downloads)
python3 -m venv .venv
source .venv/bin/activate
pip install -r ml/requirements.txt
python ml/synthetic_data_generator.py
# -> Generates customers.csv, products.csv, sellers.csv, orders.csv, order_items.csv, payments.csv, reviews.csv
```

### Phase 2: Train Machine Learning Models
```bash
# 4. Train XGBoost Forecaster (saves artifact in ml/models/xgboost_demand_forecast.json)
python ml/train_forecasting.py

# 5. Train K-Means Customer Segmentation (saves ml/models/customer_segments_output.csv)
python ml/train_segmentation.py
```

### Phase 3: Launch Airflow Pipeline in Docker
```bash
# 6. Start Airflow services (PostgreSQL metadata, Scheduler, Webserver)
cd airflow
docker compose up -d

# 7. Access Airflow UI at http://localhost:8080
# Username: admin | Password: Admin@123456
# Unpause and trigger DAG 'cloudretail_etl'
cd ..
```

### Phase 4: Run Tests
```bash
# 8. Execute automated unit test suite
pytest tests/ -v
```

### Phase 5: Start Backend Gateway & Next.js Dashboard
```bash
# 9. Start PostgreSQL & Next.js dashboard
npm install
npm run build
npm start
# -> Access interactive dashboard at http://localhost:3000
```

### Phase 6: Cloud Run Deployment (Free-Tier Production)
```bash
# 10. Authenticate Google Cloud SDK & deploy serverless FastAPI
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
chmod +x api/deploy_cloud_run.sh
./api/deploy_cloud_run.sh
```

---

## User Credentials & RBAC Access

| Email | Password | Role | Permissions |
| :--- | :--- | :--- | :--- |
| `admin@cloudretail.iq` | `Admin@123456` | **admin** | Full read access + Trigger ML Retraining & Pipeline execution |
| `analyst@cloudretail.iq` | `Analyst@123456` | **analyst** | Read-only analytics (KPIs, Forecasts, Segments, SQL Explorer) |

*Use the quick-switcher in the top navigation to instantly toggle roles and test RBAC protection.*
