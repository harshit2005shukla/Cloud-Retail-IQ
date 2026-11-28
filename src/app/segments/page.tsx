"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { RFMSegmentsView } from "../components/RFMSegmentsView";
import { ArrowLeft, Users, Filter, Download } from "lucide-react";

export default function SegmentsPage() {
  const [summaries, setSummaries] = useState<any[]>([]);
  const [sampleCustomers, setSampleCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/segments")
      .then((res) => res.json())
      .then((data) => {
        if (data.summaries) {
          setSummaries(data.summaries);
          setSampleCustomers(data.sampleCustomers || []);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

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
          <div className="text-xs text-slate-500 font-mono">Algorithm: K-Means (k=4, silhouette=0.584)</div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center space-x-2">
              <Users className="w-6 h-6 text-indigo-600" />
              <span>Customer RFM Segmentation & Cohort Discovery</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Recency, Frequency, and Monetary log-transformed clustering mapping buyers to 4 automated CRM playbooks.
            </p>
          </div>
        </div>

        <RFMSegmentsView
          summaries={summaries}
          sampleCustomers={sampleCustomers}
        />
      </div>
    </div>
  );
}
