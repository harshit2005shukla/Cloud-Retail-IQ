"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Play,
  Terminal,
  Database,
  ArrowRight,
  Layers,
  ShieldCheck,
  Cpu,
  FileCheck,
} from "lucide-react";

interface EtlRun {
  id: number;
  dagId: string;
  runId: string;
  status: string;
  executionDate: string;
  durationSec: number;
  rowsProcessed: number;
  rawOrdersCount: number;
  rawItemsCount: number;
  rawCustomersCount: number;
  triggeredBy: string;
  logs: string;
}

interface PipelineStatusViewProps {
  runs: EtlRun[];
}

export function PipelineStatusView({ runs }: PipelineStatusViewProps) {
  const [selectedRun, setSelectedRun] = useState<EtlRun | null>(runs[0] || null);

  const dagTasks = [
    { id: "extract", label: "Extract (CSV -> GCS)", icon: Layers, status: "SUCCESS" },
    { id: "validate", label: "Validate Raw Schema", icon: FileCheck, status: "SUCCESS" },
    { id: "transform", label: "Transform (Pandas)", icon: Cpu, status: "SUCCESS" },
    { id: "staging", label: "Load BQ Staging", icon: Database, status: "SUCCESS" },
    { id: "star_schema", label: "Build Star Schema", icon: Database, status: "SUCCESS" },
    { id: "dq_checks", label: "Data Quality Checks", icon: ShieldCheck, status: "SUCCESS" },
    { id: "ml_trigger", label: "Trigger ML Retrain", icon: Play, status: "SUCCESS" },
  ];

  return (
    <div className="space-y-6">
      {/* Airflow DAG Visual Graph */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-2">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                Airflow DAG Pipeline Graph: <span className="font-mono text-blue-600 dark:text-blue-400">cloudretail_etl</span>
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                ACTIVE @daily
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Idempotent batch orchestration with retries, BigQuery partitioning, and automated DQ gates
            </p>
          </div>
        </div>

        {/* Task Nodes Diagram */}
        <div className="overflow-x-auto py-6">
          <div className="flex items-center space-x-2 min-w-[760px] justify-between">
            {dagTasks.map((task, idx) => {
              const Icon = task.icon;
              return (
                <React.Fragment key={task.id}>
                  <div className="flex flex-col items-center group">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 mt-2 text-center max-w-[95px] leading-tight">
                      {task.label}
                    </span>
                    <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center">
                      <CheckCircle2 className="w-2.5 h-2.5 mr-0.5" /> PASSED
                    </span>
                  </div>

                  {idx < dagTasks.length - 1 && (
                    <div className="flex-1 flex items-center justify-center text-slate-300 dark:text-slate-600 px-1">
                      <div className="h-0.5 w-full bg-slate-200 dark:bg-slate-700 relative">
                        <ArrowRight className="w-3.5 h-3.5 absolute right-0 top-1/2 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Execution History & Live Log Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Runs History */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <h4 className="font-semibold text-slate-900 dark:text-white text-sm mb-3">
            Recent Airflow Batch Execution Runs
          </h4>
          <div className="space-y-2.5">
            {runs.map((r) => {
              const isSelected = selectedRun?.id === r.id;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRun(r)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/30"
                      : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      {r.runId}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {r.status}
                    </span>
                  </div>
                  <div className="flex items-center space-x-4 text-[11px] text-slate-500 mt-2">
                    <span className="flex items-center">
                      <Clock className="w-3 h-3 mr-1" /> {r.durationSec}s
                    </span>
                    <span>Rows: {r.rowsProcessed.toLocaleString()}</span>
                    <span>Triggered by: {r.triggeredBy}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Airflow Execution Logs */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-sm text-slate-200 font-mono text-xs flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3 text-slate-400">
            <div className="flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span className="font-semibold text-white">Task Instance Log Viewer</span>
            </div>
            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-300">
              Run: {selectedRun?.runId.substring(0, 18)}...
            </span>
          </div>

          <pre className="flex-1 overflow-y-auto whitespace-pre-wrap leading-relaxed text-[11px] text-slate-300 scrollbar-thin scrollbar-thumb-slate-700">
            {selectedRun?.logs || "No logs available for selected task."}
          </pre>
        </div>
      </div>
    </div>
  );
}
