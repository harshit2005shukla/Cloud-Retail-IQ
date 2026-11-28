"use client";

import React, { useState } from "react";
import {
  X,
  RefreshCw,
  ShieldAlert,
  CheckCircle2,
  Cpu,
  Layers,
  Database,
  Lock,
} from "lucide-react";

interface AdminRetrainModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: { email: string; name: string; role: string; token: string };
  onSuccess: () => void;
}

export function AdminRetrainModal({
  isOpen,
  onClose,
  currentUser,
  onSuccess,
}: AdminRetrainModalProps) {
  const [isRetraining, setIsRetraining] = useState(false);
  const [retrainStep, setRetrainStep] = useState(0);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const isAdmin = currentUser.role === "admin";

  const handleStartRetrain = async () => {
    setErrorMessage(null);
    setResultMessage(null);

    // Call /api/admin/retrain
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
        setErrorMessage(data.message || data.error || "Retraining forbidden by RBAC policy.");
        return;
      }

      // Progress animation
      setTimeout(() => setRetrainStep(2), 600);
      setTimeout(() => setRetrainStep(3), 1200);
      setTimeout(() => setRetrainStep(4), 1800);
      setTimeout(() => {
        setIsRetraining(false);
        setRetrainStep(5);
        setResultMessage(data.message);
        onSuccess();
      }, 2400);
    } catch (err: any) {
      setIsRetraining(false);
      setErrorMessage(err.message || "Failed to trigger retrain endpoint.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 rounded-xl text-blue-600 dark:text-blue-400">
            <RefreshCw className={`w-5 h-5 ${isRetraining ? "animate-spin" : ""}`} />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-lg">
              Trigger ML Model Retraining
            </h3>
            <p className="text-xs text-slate-500">
              Role-Based Access Control (RBAC): Admin only endpoint
            </p>
          </div>
        </div>

        {/* User Role Banner */}
        <div className="mb-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500">Authenticated User:</span>
            <p className="font-semibold text-slate-900 dark:text-white">{currentUser.name}</p>
            <span className="text-[11px] text-slate-400">{currentUser.email}</span>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full font-bold uppercase text-[10px] ${
              isAdmin
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
            }`}
          >
            Role: {currentUser.role}
          </span>
        </div>

        {!isAdmin ? (
          <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl space-y-2 mb-4">
            <div className="flex items-center space-x-2 text-rose-700 dark:text-rose-400 font-semibold text-xs">
              <ShieldAlert className="w-4 h-4" />
              <span>RBAC Access Restricted (HTTP 403)</span>
            </div>
            <p className="text-xs text-rose-600 dark:text-rose-300">
              Your active session has the <strong>analyst</strong> role. Analysts can inspect KPIs, forecasts, and RFM segments, but cannot retrain production machine learning weights.
            </p>
            <p className="text-[11px] text-slate-500 pt-1">
              Tip: Switch to <strong>Admin</strong> using the role switcher in the top navigation to test the full retraining workflow.
            </p>
          </div>
        ) : (
          <div className="space-y-4 mb-4">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Triggering this job executes:
            </p>
            <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 list-disc pl-4">
              <li>Pulling latest BigQuery partition from <code className="font-mono text-blue-600">cloudretail_dw.fact_sales</code></li>
              <li>Re-computing 22 time-series features (lags, holidays, rolling windows)</li>
              <li>Training XGBoost Regressor (300 estimators, early stopping)</li>
              <li>Re-clustering customer RFM segments with optimal K-Means silhouette</li>
              <li>Overwriting container artifacts in Cloud Run microservice</li>
            </ul>

            {/* Stepper Progress */}
            {isRetraining && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                  <span>
                    {retrainStep === 1 && "Step 1/4: Querying BigQuery fact table partition..."}
                    {retrainStep === 2 && "Step 2/4: Constructing 22 lag & rolling features..."}
                    {retrainStep === 3 && "Step 3/4: Fitting XGBoost & calculating MAE/RMSE..."}
                    {retrainStep === 4 && "Step 4/4: Exporting model artifact to Cloud Run..."}
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-blue-600 h-full transition-all duration-500 rounded-full"
                    style={{ width: `${(retrainStep / 4) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {resultMessage && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-800 dark:text-emerald-300 flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>{resultMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-800 dark:text-rose-300 flex items-start space-x-2">
                <ShieldAlert className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
          {isAdmin && (
            <button
              onClick={handleStartRetrain}
              disabled={isRetraining}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white shadow-sm disabled:opacity-50 flex items-center space-x-1.5"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{isRetraining ? "Training..." : "Start ML Retraining"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
