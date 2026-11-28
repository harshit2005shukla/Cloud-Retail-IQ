"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Cpu,
  Layers,
  Database,
  CheckCircle2,
  Terminal,
  User,
  Key,
} from "lucide-react";

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState({
    email: "admin@cloudretail.iq",
    name: "Marcus Vance (Staff Data Eng)",
    role: "admin",
    token: "mock_admin_token",
  });

  const [isRetraining, setIsRetraining] = useState(false);
  const [retrainStep, setRetrainStep] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isAdmin = currentUser.role === "admin";

  const handleToggleRole = (role: "admin" | "analyst") => {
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
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleTriggerRetrain = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsRetraining(true);
    setRetrainStep(1);

    try {
      const res = await fetch("/api/admin/retrain", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${currentUser.token}`,
        },
        body: JSON.stringify({
          role: currentUser.role,
          email: currentUser.email,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setIsRetraining(false);
        setErrorMessage(data.message || data.error || "Operation forbidden by RBAC policy.");
        return;
      }

      setTimeout(() => setRetrainStep(2), 600);
      setTimeout(() => setRetrainStep(3), 1200);
      setTimeout(() => setRetrainStep(4), 1800);
      setTimeout(() => {
        setIsRetraining(false);
        setRetrainStep(5);
        setStatusMessage(data.message);
      }, 2400);
    } catch (err: any) {
      setIsRetraining(false);
      setErrorMessage(err.message || "Failed to trigger retrain endpoint.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Overview Dashboard
          </Link>
          <div className="text-xs text-slate-500 font-mono">RBAC Policy: POST /admin/retrain</div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center space-x-2">
              <ShieldCheck className="w-6 h-6 text-blue-600" />
              <span>Admin & MLOps Control Console</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Trigger model weight synchronization with BigQuery fact partitions and manage machine learning pipelines.
            </p>
          </div>

          {/* Quick Role Toggle */}
          <div className="flex items-center bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
            <span className="text-slate-400 mr-2 text-[11px] font-semibold">Active Session:</span>
            <button
              onClick={() => handleToggleRole("admin")}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                isAdmin
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Admin Role
            </button>
            <button
              onClick={() => handleToggleRole("analyst")}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                !isAdmin
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              Analyst Role
            </button>
          </div>
        </div>

        {/* Current User Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300">
              <User className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">{currentUser.name}</div>
              <div className="text-xs text-slate-500">{currentUser.email}</div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                isAdmin
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
              }`}
            >
              Role: {currentUser.role}
            </span>
          </div>
        </div>

        {/* Retraining Action Section */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-base flex items-center space-x-2">
                <Cpu className="w-5 h-5 text-blue-600" />
                <span>On-Demand Machine Learning Retraining</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Protected endpoint: <code className="font-mono text-blue-600">POST /admin/retrain</code>
              </p>
            </div>
          </div>

          {!isAdmin ? (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl space-y-2">
              <div className="flex items-center space-x-2 text-rose-700 dark:text-rose-400 font-bold text-xs">
                <ShieldAlert className="w-5 h-5" />
                <span>RBAC ACCESS FORBIDDEN (HTTP 403)</span>
              </div>
              <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                The current session has the <strong>analyst</strong> role. In production, only users with the <strong>admin</strong> role can retrain production model artifacts and trigger container updates on Google Cloud Run.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => handleToggleRole("admin")}
                  className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700 transition-colors"
                >
                  Switch to Admin Role to Test Retraining
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Triggering the retraining pipeline extracts the latest partitioned transaction records from <code className="font-mono text-blue-600">cloudretail_dw.fact_sales</code>, recalculates 22 engineered features, executes XGBoost model fitting with early stopping, updates K-Means RFM clustering centroids, and synchronizes artifacts with Cloud Run.
              </p>

              {isRetraining && (
                <div className="space-y-2 p-4 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-900">
                  <div className="flex items-center justify-between text-xs font-semibold text-blue-700 dark:text-blue-300">
                    <span className="flex items-center">
                      <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                      {retrainStep === 1 && "Step 1/4: Querying BigQuery partition data..."}
                      {retrainStep === 2 && "Step 2/4: Generating 22 lag and rolling features..."}
                      {retrainStep === 3 && "Step 3/4: Training XGBoost Regressor (300 trees)..."}
                      {retrainStep === 4 && "Step 4/4: Exporting model artifacts to Cloud Run..."}
                    </span>
                    <span>{Math.min(100, retrainStep * 25)}%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-full transition-all duration-500 rounded-full"
                      style={{ width: `${(retrainStep / 4) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {statusMessage && (
                <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-start space-x-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="flex items-center space-x-3 pt-2">
                <button
                  onClick={handleTriggerRetrain}
                  disabled={isRetraining}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md shadow-blue-500/20 transition-all flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isRetraining ? "animate-spin" : ""}`} />
                  <span>{isRetraining ? "Retraining Models..." : "Trigger Model Retrain (Admin)"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
