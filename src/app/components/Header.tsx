"use client";

import React from "react";
import Link from "next/link";
import {
  Cloud,
  Database,
  Cpu,
  ShieldCheck,
  UserCheck,
  RefreshCw,
  Moon,
  Sun,
  Activity,
  LogIn,
  Sliders,
} from "lucide-react";

interface HeaderProps {
  currentUser: { email: string; name: string; role: string; token: string };
  onSwitchUser: (role: "admin" | "analyst") => void;
  onOpenRetrainModal: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Header({
  currentUser,
  onSwitchUser,
  onOpenRetrainModal,
  isDark,
  onToggleTheme,
  activeTab,
  setActiveTab,
}: HeaderProps) {
  const isAdmin = currentUser.role === "admin";

  const navTabs = [
    { id: "overview", label: "Executive KPIs", href: "/" },
    { id: "nlp", label: "Customer Voice (NLP)", href: "/customer-voice" },
    { id: "forecast", label: "XGBoost Forecasting", href: "/forecast" },
    { id: "segments", label: "RFM Segmentation", href: "/segments" },
    { id: "etl", label: "Airflow & DQ Checks", href: "/" },
    { id: "sql", label: "BigQuery SQL (8 Queries)", href: "/" },
    { id: "architecture", label: "Architecture & GCP", href: "/" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <Link href="/" className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl text-white shadow-md shadow-blue-500/20 hover:opacity-90 transition-opacity">
              <Cloud className="w-6 h-6" />
            </Link>
            <div>
              <div className="flex items-center space-x-2">
                <Link href="/" className="font-bold text-lg text-slate-900 dark:text-white tracking-tight hover:opacity-90">
                  CloudRetail <span className="text-blue-600 dark:text-blue-400">IQ</span>
                </Link>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                  v2.4 Production
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                GCP Cloud Sales Analytics & ML Pipeline
              </p>
            </div>
          </div>

          {/* Center Cloud Status Badges */}
          <div className="hidden lg:flex items-center space-x-2">
            <div className="flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse mr-1.5" />
              BigQuery Star Schema: Healthy
            </div>
            <div className="flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
              <Activity className="w-3.5 h-3.5 mr-1" />
              Cloud Run: us-central1
            </div>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Quick RBAC Switcher */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1 border border-slate-200 dark:border-slate-700 text-xs">
              <button
                onClick={() => onSwitchUser("admin")}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md font-medium transition-all ${
                  isAdmin
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
                title="Switch to Admin role (can trigger ML retrain)"
              >
                Admin
              </button>
              <button
                onClick={() => onSwitchUser("analyst")}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md font-medium transition-all ${
                  !isAdmin
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
                title="Switch to Analyst role (read-only RBAC)"
              >
                Analyst
              </button>
            </div>

            {/* Admin Console Page Link */}
            <Link
              href="/admin"
              className="hidden sm:flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Open Admin & MLOps Control Console"
            >
              <Sliders className="w-3.5 h-3.5 text-blue-500" />
              <span>Admin Page</span>
            </Link>

            {/* Trigger ML Retrain button */}
            <button
              onClick={onOpenRetrainModal}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shadow-sm ${
                isAdmin
                  ? "bg-slate-900 hover:bg-slate-800 text-white dark:bg-blue-600 dark:hover:bg-blue-700 cursor-pointer"
                  : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed"
              }`}
              title={isAdmin ? "Trigger ML retraining pipeline" : "Admin role required to trigger retraining"}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Retrain ML</span>
            </button>

            {/* Login Link */}
            <Link
              href="/login"
              className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg transition-colors"
              title="Sign in with credentials"
            >
              <LogIn className="w-4 h-4" />
            </Link>

            {/* Theme Toggle */}
            <button
              onClick={onToggleTheme}
              className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex space-x-1 sm:space-x-4 border-t border-slate-100 dark:border-slate-800/80 overflow-x-auto py-2 scrollbar-none">
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <Link
            href="/customer-voice"
            className="px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap text-indigo-600 dark:text-indigo-400 font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
          >
            Customer Voice (NLP) &rarr;
          </Link>
          <Link
            href="/sales-trend"
            className="px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40"
          >
            Sales Trend &rarr;
          </Link>
        </nav>
      </div>
    </header>
  );
}
