"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ForecastChart } from "../components/ForecastChart";
import { ArrowLeft, Cpu, Sparkles, Sliders } from "lucide-react";

export default function ForecastPage() {
  const [category, setCategory] = useState("beleza_saude");
  const [horizon, setHorizon] = useState(30);
  const [points, setPoints] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({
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

  useEffect(() => {
    fetch(`/api/forecast?product_category=${category}&horizon=${horizon}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.points) {
          setPoints(data.points);
          if (data.modelMetrics) {
            setMetrics(data.modelMetrics);
          }
        }
      })
      .catch((err) => console.warn(err));
  }, [category, horizon]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Overview Dashboard
          </Link>
          <div className="text-xs text-slate-500 font-mono">Microservice: FastAPI /forecast</div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center space-x-2">
              <Cpu className="w-6 h-6 text-amber-500" />
              <span>XGBoost Time-Series Demand Forecasting</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Category-level daily demand predictions evaluated on a strict temporal train/test split.
            </p>
          </div>
        </div>

        <ForecastChart
          initialPoints={points}
          category={category}
          onCategoryChange={setCategory}
          horizon={horizon}
          onHorizonChange={setHorizon}
          metrics={metrics}
        />
      </div>
    </div>
  );
}
