"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles, MessageSquare } from "lucide-react";
import { CustomerVoiceView } from "../components/CustomerVoiceView";

export default function CustomerVoicePage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Navigation & Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Executive Dashboard
          </Link>
          <div className="text-xs text-slate-500 font-mono">
            Model: Scikit-learn TF-IDF + LogisticRegression / CalibratedLinearSVC
          </div>
        </div>

        {/* Page Header Banner */}
        <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-indigo-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 mb-2">
                <Sparkles className="w-3.5 h-3.5 mr-1 text-indigo-300" /> Natural Language Processing (NLP) Module
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Customer Voice & Review Intelligence
              </h1>
              <p className="mt-1 text-sm text-indigo-200 max-w-3xl leading-relaxed">
                Multilingual text normalization (Portuguese & English), TF-IDF 3-class sentiment classification, and NMF topic decomposition extracting root cause complaint drivers from over 99,000 Olist customer reviews.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-semibold">
                64.2% Positive Satisfaction
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/30 text-rose-300 font-semibold">
                21.0% Negative Churn Risk
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Customer Voice Body */}
        <CustomerVoiceView />
      </div>
    </div>
  );
}
