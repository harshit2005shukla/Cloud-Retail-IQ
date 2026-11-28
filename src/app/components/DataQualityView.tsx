"use client";

import React from "react";
import { ShieldCheck, AlertTriangle, CheckCircle, XCircle, FileSpreadsheet } from "lucide-react";

interface DQReport {
  id: number;
  checkName: string;
  tableName: string;
  checkType: string;
  severity: string;
  passed: boolean;
  totalRecords: number;
  failedRecords: number;
  failureRate: string;
  details: string;
  checkTimestamp: string;
}

interface DataQualityViewProps {
  reports: DQReport[];
  passRate: number;
}

export function DataQualityView({ reports, passRate }: DataQualityViewProps) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-semibold text-slate-900 dark:text-white text-base">
              Automated BigQuery Data Quality Suite
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated validation gates running inside the Airflow pipeline before downstream model training
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="text-right">
            <span className="text-[11px] text-slate-400">Quality Score</span>
            <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {passRate}% Passing
            </div>
          </div>
          <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-600">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Reports Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-medium border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="py-2.5 px-3">Check Name</th>
              <th className="py-2.5 px-3">Target Table</th>
              <th className="py-2.5 px-3">Check Type</th>
              <th className="py-2.5 px-3">Severity</th>
              <th className="py-2.5 px-3 text-center">Status</th>
              <th className="py-2.5 px-3 text-right">Rows Checked</th>
              <th className="py-2.5 px-3 text-right">Failures</th>
              <th className="py-2.5 px-3">Assertion Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {reports.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="py-2.5 px-3 font-mono font-medium text-slate-900 dark:text-white">
                  {r.checkName}
                </td>
                <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 font-mono">
                  {r.tableName}
                </td>
                <td className="py-2.5 px-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {r.checkType}
                  </span>
                </td>
                <td className="py-2.5 px-3">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      r.severity === "CRITICAL"
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {r.severity}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-center">
                  {r.passed ? (
                    <span className="inline-flex items-center text-emerald-600 font-semibold">
                      <CheckCircle className="w-4 h-4 mr-1" /> PASS
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-rose-600 font-semibold">
                      <XCircle className="w-4 h-4 mr-1" /> FAIL
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300 font-mono">
                  {r.totalRecords.toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right font-mono">
                  {r.failedRecords > 0 ? (
                    <span className="text-amber-600 dark:text-amber-400 font-bold">
                      {r.failedRecords} ({r.failureRate}%)
                    </span>
                  ) : (
                    <span className="text-slate-400">0 (0.00%)</span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 text-[11px] max-w-xs truncate" title={r.details}>
                  {r.details}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
        <span>Airflow Gate Rule: Critical failures raise `ValueError` and halt the DAG run immediately.</span>
        <span className="font-mono text-[11px]">Audit table: cloudretail_dw.dq_quality_reports</span>
      </div>
    </div>
  );
}
