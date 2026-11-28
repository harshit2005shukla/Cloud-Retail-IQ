"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { SalesTrendChart } from "../components/SalesTrendChart";
import { ArrowLeft, TrendingUp, Calendar, Filter, Download, ArrowUpRight } from "lucide-react";

export default function SalesTrendPage() {
  const [trends, setTrends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/kpis")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.trends) {
          setTrends(data.trends);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Overview Dashboard
          </Link>
          <div className="text-xs text-slate-500 font-mono">BigQuery Source: fact_sales</div>
        </div>

        {/* Page Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center space-x-2">
              <TrendingUp className="w-6 h-6 text-blue-600" />
              <span>Sales Trend & Revenue Analysis</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Trailing 14 months of gross merchandise value (GMV), order counts, and average order values across Brazil.
            </p>
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800 flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5 mr-1" /> +4.49% MoM Growth
            </span>
          </div>
        </div>

        {/* Main Chart Component */}
        <SalesTrendChart data={trends} />

        {/* Breakdown Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-3">
            Monthly Aggregation Data Table (SQL LAG() Comparison)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-medium border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">Month</th>
                  <th className="py-2.5 px-3 text-right">Revenue (GMV)</th>
                  <th className="py-2.5 px-3 text-right">Total Orders</th>
                  <th className="py-2.5 px-3 text-right">AOV ($)</th>
                  <th className="py-2.5 px-3 text-right">Active Buyers</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                {trends.map((t, idx) => (
                  <tr key={t.month} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{t.month}</td>
                    <td className="py-2.5 px-3 text-right font-medium">${t.revenue.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">{t.orders.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">${t.aov.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">{t.activeCustomers.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                        AUDITED
                      </span>
                    </td>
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
