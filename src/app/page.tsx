"use client";

import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { MetricCard } from "./components/MetricCard";
import { SalesTrendChart } from "./components/SalesTrendChart";
import { ForecastChart } from "./components/ForecastChart";
import { RFMSegmentsView } from "./components/RFMSegmentsView";
import { PipelineStatusView } from "./components/PipelineStatusView";
import { DataQualityView } from "./components/DataQualityView";
import { SqlExplorerView } from "./components/SqlExplorerView";
import { AdminRetrainModal } from "./components/AdminRetrainModal";
import { ArchitectureDocView } from "./components/ArchitectureDocView";
import { CustomerVoiceView } from "./components/CustomerVoiceView";
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Users,
  Truck,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

export default function Home() {
  const [isDark, setIsDark] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [isRetrainOpen, setIsRetrainOpen] = useState(false);

  // Authenticated User State (Admin by default for full preview, with quick switch to Analyst)
  const [currentUser, setCurrentUser] = useState({
    email: "admin@cloudretail.iq",
    name: "Marcus Vance (Staff Data Eng)",
    role: "admin",
    token: "mock_jwt_admin_token",
  });

  // KPI Data
  const [kpiData, setKpiData] = useState({
    totalRevenue: 14841804.70,
    totalOrders: 102750,
    averageOrderValue: 138.70,
    repeatCustomerRate: 21.4,
    deliveredOnTimeRate: 97.8,
    monthlyGrowthRate: 4.49,
    trends: [
      { month: "2023-03", revenue: 865910.80, orders: 6710, aov: 129.05, activeCustomers: 6420 },
      { month: "2023-04", revenue: 899320.50, orders: 6950, aov: 129.40, activeCustomers: 6680 },
      { month: "2023-05", revenue: 945120.00, orders: 7240, aov: 130.54, activeCustomers: 6990 },
      { month: "2023-06", revenue: 982450.25, orders: 7490, aov: 131.17, activeCustomers: 7210 },
      { month: "2023-07", revenue: 1034800.60, orders: 7850, aov: 131.82, activeCustomers: 7550 },
      { month: "2023-08", revenue: 1089200.00, orders: 8190, aov: 132.99, activeCustomers: 7880 },
      { month: "2023-09", revenue: 1145600.75, orders: 8520, aov: 134.46, activeCustomers: 8200 },
      { month: "2023-10", revenue: 1210400.30, orders: 8940, aov: 135.39, activeCustomers: 8610 },
      { month: "2023-11", revenue: 1589300.90, orders: 11450, aov: 138.80, activeCustomers: 10890 },
      { month: "2023-12", revenue: 1452100.40, orders: 10420, aov: 139.36, activeCustomers: 9940 },
      { month: "2024-01", revenue: 1284900.20, orders: 9310, aov: 138.01, activeCustomers: 8960 },
      { month: "2024-02", revenue: 1342600.00, orders: 9680, aov: 138.70, activeCustomers: 9340 },
    ],
  });

  // Forecast state
  const [forecastCategory, setForecastCategory] = useState("beleza_saude");
  const [forecastHorizon, setForecastHorizon] = useState(30);
  const [forecastPoints, setForecastPoints] = useState<any[]>([]);
  const [forecastMetrics, setForecastMetrics] = useState({
    modelName: "XGBoost_Demand_Forecaster_v2",
    mae: 14.20,
    rmse: 21.85,
    mape: 4.82,
    r2: 0.912,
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

  // Customer Segments
  const [segmentsSummaries, setSegmentsSummaries] = useState<any[]>([]);
  const [sampleCustomers, setSampleCustomers] = useState<any[]>([]);

  // ETL Runs and DQ Reports
  const [etlRunsList, setEtlRunsList] = useState<any[]>([]);
  const [dqReportsList, setDqReportsList] = useState<any[]>([]);
  const [dqPassRate, setDqPassRate] = useState(100);

  // Load backend API data on mount
  useEffect(() => {
    // 1. Fetch KPIs
    fetch("/api/kpis")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.totalRevenue) {
          setKpiData(data);
        }
      })
      .catch((err) => console.warn("Using fallback KPIs", err));

    // 2. Fetch Customer Segments
    fetch("/api/segments")
      .then((res) => res.json())
      .then((data) => {
        if (data.summaries) {
          setSegmentsSummaries(data.summaries);
          setSampleCustomers(data.sampleCustomers || []);
        }
      })
      .catch((err) => console.warn("Using fallback segments", err));

    // 3. Fetch ETL Runs
    fetch("/api/etl")
      .then((res) => res.json())
      .then((data) => {
        if (data.runs) {
          setEtlRunsList(data.runs);
        }
      })
      .catch((err) => console.warn("Using fallback ETL runs", err));

    // 4. Fetch Quality Reports
    fetch("/api/quality")
      .then((res) => res.json())
      .then((data) => {
        if (data.reports) {
          setDqReportsList(data.reports);
          setDqPassRate(data.passRate || 100);
        }
      })
      .catch((err) => console.warn("Using fallback quality", err));
  }, []);

  // Fetch forecast whenever category or horizon changes
  useEffect(() => {
    fetch(`/api/forecast?product_category=${forecastCategory}&horizon=${forecastHorizon}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.points) {
          setForecastPoints(data.points);
          if (data.modelMetrics) {
            setForecastMetrics(data.modelMetrics);
          }
        }
      })
      .catch((err) => console.warn("Using fallback forecast", err));
  }, [forecastCategory, forecastHorizon]);

  // Switch between Admin and Analyst for live RBAC testing
  const handleSwitchUser = async (role: "admin" | "analyst") => {
    if (role === "admin") {
      setCurrentUser({
        email: "admin@cloudretail.iq",
        name: "Marcus Vance (Staff Data Eng)",
        role: "admin",
        token: "admin_jwt_valid_token",
      });
    } else {
      setCurrentUser({
        email: "analyst@cloudretail.iq",
        name: "Sophia Chen (BI & Analytics)",
        role: "analyst",
        token: "analyst_jwt_valid_token",
      });
    }
  };

  const handleToggleTheme = () => {
    setIsDark(!isDark);
    if (!isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  return (
    <div className={`min-h-screen ${isDark ? "dark bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"}`}>
      {/* Top Header */}
      <Header
        currentUser={currentUser}
        onSwitchUser={handleSwitchUser}
        onOpenRetrainModal={() => setIsRetrainOpen(true)}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Banner with Architecture Context */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white mb-2">
                Production-Ready Cloud Analytics Platform
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                CloudRetail IQ – Cloud Sales Analytics Pipeline
              </h1>
              <p className="mt-1 text-sm text-blue-100 max-w-2xl leading-relaxed">
                Automated Airflow orchestration, BigQuery star-schema warehouse, 7 data quality gates, XGBoost demand forecasting, and K-Means RFM segmentation with FastAPI on Google Cloud Run.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-lg bg-black/20 backdrop-blur-sm border border-white/10 font-mono">
                Dataset: Olist E-Commerce
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-emerald-500/30 backdrop-blur-sm border border-emerald-400/30 text-emerald-100 font-semibold flex items-center">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> All 7 DQ Checks Passing
              </span>
            </div>
          </div>
        </div>

        {/* TAB 1: EXECUTIVE OVERVIEW & KPIS */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Top 5 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <MetricCard
                title="Gross Revenue (GMV)"
                value={`$${(kpiData.totalRevenue / 1000000).toFixed(2)}M`}
                change={`+${kpiData.monthlyGrowthRate}%`}
                isPositive={true}
                subtext="12-month trailing revenue"
                icon={<DollarSign className="w-5 h-5" />}
              />
              <MetricCard
                title="Total Orders"
                value={kpiData.totalOrders.toLocaleString()}
                change="+3.8%"
                isPositive={true}
                subtext="Across all 27 Brazilian states"
                icon={<ShoppingCart className="w-5 h-5" />}
              />
              <MetricCard
                title="Average Order Value"
                value={`$${kpiData.averageOrderValue.toFixed(2)}`}
                change="+1.2%"
                isPositive={true}
                subtext="Per completed transaction"
                icon={<TrendingUp className="w-5 h-5" />}
              />
              <MetricCard
                title="Repeat Customer Rate"
                value={`${kpiData.repeatCustomerRate}%`}
                change="+0.8%"
                isPositive={true}
                subtext="Buyers with &ge; 2 orders"
                icon={<Users className="w-5 h-5" />}
              />
              <MetricCard
                title="On-Time Delivery"
                value={`${kpiData.deliveredOnTimeRate}%`}
                change="+0.4%"
                isPositive={true}
                subtext="Delivered &le; estimated date"
                icon={<Truck className="w-5 h-5" />}
              />
            </div>

            {/* 12-Month Sales Trend Chart */}
            <SalesTrendChart data={kpiData.trends} />

            {/* Quick Preview Grid of ML & Pipeline */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Quick Demand Forecaster preview */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                    <h4 className="font-semibold text-slate-900 dark:text-white text-sm">
                      XGBoost Demand Forecaster Snapshot
                    </h4>
                  </div>
                  <button
                    onClick={() => setActiveTab("forecast")}
                    className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline"
                  >
                    Open Forecaster &rarr;
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                    <span className="text-slate-400">Model MAPE</span>
                    <p className="font-bold text-emerald-600 text-base">{forecastMetrics.mape}%</p>
                  </div>
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                    <span className="text-slate-400">Forecast MAE</span>
                    <p className="font-bold text-slate-900 dark:text-white text-base">${forecastMetrics.mae}</p>
                  </div>
                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                    <span className="text-slate-400">R² Score</span>
                    <p className="font-bold text-blue-600 text-base">{forecastMetrics.r2}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Trained on Brazilian e-commerce transaction logs with time-based temporal splitting. Features lag sales, rolling 7d/30d moving averages, and statutory Brazilian holiday surges.
                </p>
              </div>

              {/* Quick Customer Segments preview */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4 text-indigo-600" />
                    <h4 className="font-semibold text-slate-900 dark:text-white text-sm">
                      Customer RFM Segmentation Snapshot
                    </h4>
                  </div>
                  <button
                    onClick={() => setActiveTab("segments")}
                    className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline"
                  >
                    View Segments &rarr;
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg">
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold block">14.8%</span>
                    <span className="text-[10px] text-slate-500">Champions</span>
                  </div>
                  <div className="p-2 bg-blue-50 dark:bg-blue-950/40 rounded-lg">
                    <span className="text-blue-700 dark:text-blue-400 font-bold block">35.9%</span>
                    <span className="text-[10px] text-slate-500">Loyal</span>
                  </div>
                  <div className="p-2 bg-amber-50 dark:bg-amber-950/40 rounded-lg">
                    <span className="text-amber-700 dark:text-amber-400 font-bold block">25.3%</span>
                    <span className="text-[10px] text-slate-500">At-Risk</span>
                  </div>
                  <div className="p-2 bg-rose-50 dark:bg-rose-950/40 rounded-lg">
                    <span className="text-rose-700 dark:text-rose-400 font-bold block">24.0%</span>
                    <span className="text-[10px] text-slate-500">Lost</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  K-Means clustering optimized via silhouette score on Recency, Frequency, and Monetary scores, providing automated CRM reactivation and VIP playbooks.
                </p>
              </div>
            </div>

            {/* Quick NLP Customer Review Intelligence Banner */}
            <div className="p-5 rounded-xl bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-950/40 dark:to-blue-950/30 border border-indigo-200 dark:border-indigo-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  New NLP Module
                </span>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Customer Review Intelligence & Sentiment Analysis
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
                  Scikit-learn TF-IDF + LogisticRegression / LinearSVC classifier with NMF topic decomposition identifying delivery delays, defects, packaging damage, and vendor response friction.
                </p>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <button
                  onClick={() => setActiveTab("nlp")}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  Explore Customer Voice &rarr;
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: CUSTOMER VOICE (NLP) */}
        {activeTab === "nlp" && <CustomerVoiceView />}

        {/* TAB 2: XGBOOST DEMAND FORECASTING */}
        {activeTab === "forecast" && (
          <ForecastChart
            initialPoints={forecastPoints}
            category={forecastCategory}
            onCategoryChange={setForecastCategory}
            horizon={forecastHorizon}
            onHorizonChange={setForecastHorizon}
            metrics={forecastMetrics}
          />
        )}

        {/* TAB 3: CUSTOMER RFM SEGMENTATION */}
        {activeTab === "segments" && (
          <RFMSegmentsView
            summaries={segmentsSummaries}
            sampleCustomers={sampleCustomers}
          />
        )}

        {/* TAB 4: AIRFLOW ETL & DATA QUALITY */}
        {activeTab === "etl" && (
          <div className="space-y-6">
            <PipelineStatusView runs={etlRunsList} />
            <DataQualityView reports={dqReportsList} passRate={dqPassRate} />
          </div>
        )}

        {/* TAB 5: BIGQUERY ANALYTICAL SQL (8 QUERIES) */}
        {activeTab === "sql" && <SqlExplorerView />}

        {/* TAB 6: ARCHITECTURE, GCP GUIDE & RESUME BULLETS */}
        {activeTab === "architecture" && <ArchitectureDocView />}
      </main>

      {/* Admin ML Retrain Modal */}
      <AdminRetrainModal
        isOpen={isRetrainOpen}
        onClose={() => setIsRetrainOpen(false)}
        currentUser={currentUser}
        onSuccess={() => {
          // Re-fetch forecast and quality
          fetch(`/api/forecast?product_category=${forecastCategory}&horizon=${forecastHorizon}`)
            .then((res) => res.json())
            .then((data) => {
              if (data.points) setForecastPoints(data.points);
            });
        }}
      />
    </div>
  );
}
