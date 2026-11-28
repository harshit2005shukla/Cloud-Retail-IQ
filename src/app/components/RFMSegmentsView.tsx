"use client";

import React, { useState } from "react";
import {
  Users,
  Search,
  Sparkles,
  ShoppingBag,
  DollarSign,
  Clock,
  ArrowRight,
  CheckCircle,
} from "lucide-react";

interface SegmentSummary {
  name: string;
  count: number;
  pct: number;
  avgRecency: number;
  avgFrequency: number;
  avgMonetary: number;
  recommendedAction: string;
}

interface CustomerSample {
  id: number;
  customerId: string;
  customerCity: string;
  customerState: string;
  recencyDays: number;
  frequency: number;
  monetary: string;
  segment: string;
  rScore: number;
  fScore: number;
  mScore: number;
  recommendedAction: string;
}

interface RFMSegmentsViewProps {
  summaries: SegmentSummary[];
  sampleCustomers: CustomerSample[];
}

export function RFMSegmentsView({ summaries, sampleCustomers }: RFMSegmentsViewProps) {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("c_8f1a92");
  const [searchQuery, setSearchQuery] = useState("");

  const activeCustomer =
    sampleCustomers.find((c) => c.customerId.toLowerCase() === selectedCustomerId.toLowerCase()) ||
    sampleCustomers[0];

  const filteredCustomers = sampleCustomers.filter(
    (c) =>
      c.customerId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.customerCity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.segment.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getSegmentColor = (seg: string) => {
    switch (seg) {
      case "Champions":
        return {
          bg: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
          badge: "bg-emerald-500",
        };
      case "Loyal":
        return {
          bg: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800",
          badge: "bg-blue-500",
        };
      case "At-Risk":
        return {
          bg: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
          badge: "bg-amber-500",
        };
      case "Lost":
      default:
        return {
          bg: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800",
          badge: "bg-rose-500",
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 Segment Strategy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaries.map((s) => {
          const style = getSegmentColor(s.name);
          return (
            <div
              key={s.name}
              className={`border rounded-xl p-4 bg-white dark:bg-slate-900 shadow-sm transition-all hover:shadow-md ${style.bg}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white">
                  {s.name}
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {s.pct}% of base
                </span>
              </div>

              <div className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
                {s.count.toLocaleString()}{" "}
                <span className="text-xs font-normal text-slate-500">users</span>
              </div>

              <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800/60 pt-2 mb-3">
                <div className="flex justify-between">
                  <span className="text-slate-400">Avg Spend:</span>
                  <span className="font-semibold">${s.avgMonetary.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Avg Frequency:</span>
                  <span className="font-semibold">{s.avgFrequency} orders</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Avg Recency:</span>
                  <span className="font-semibold">{s.avgRecency} days ago</span>
                </div>
              </div>

              <div className="p-2.5 bg-white/80 dark:bg-slate-800/80 rounded-lg text-[11px] leading-relaxed border border-slate-200/50 dark:border-slate-700/50">
                <span className="font-semibold text-slate-800 dark:text-slate-200">CRM Playbook: </span>
                {s.recommendedAction}
              </div>
            </div>
          );
        })}
      </div>

      {/* Customer Lookup & RFM Profile Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Customer Table & Search */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-3">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                Customer RFM Profiles & Segment Assignments
              </h3>
              <p className="text-xs text-slate-500">
                K-Means clustering outputs synchronized with BigQuery table `cloudretail_dw.customer_segments`
              </p>
            </div>
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search ID, city, or segment..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-medium border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">Customer ID</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3 text-right">Recency</th>
                  <th className="py-2.5 px-3 text-right">Frequency</th>
                  <th className="py-2.5 px-3 text-right">Monetary</th>
                  <th className="py-2.5 px-3">Segment</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCustomers.slice(0, 8).map((c) => {
                  const isSelected = c.customerId === selectedCustomerId;
                  const segStyle = getSegmentColor(c.segment);
                  return (
                    <tr
                      key={c.customerId}
                      onClick={() => setSelectedCustomerId(c.customerId)}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors ${
                        isSelected ? "bg-blue-50/70 dark:bg-blue-950/30" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900 dark:text-white">
                        {c.customerId}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {c.customerCity}, {c.customerState}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">
                        {c.recencyDays}d
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">
                        {c.frequency} orders
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-900 dark:text-white">
                        ${parseFloat(c.monetary).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${segStyle.bg}`}
                        >
                          {c.segment}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCustomerId(c.customerId);
                          }}
                          className="text-blue-600 dark:text-blue-400 font-medium hover:underline text-[11px]"
                        >
                          View Profile
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 1 Col: Selected Customer Deep-Dive */}
        {activeCustomer && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  RFM Profile Deep-Dive
                </span>
                <h4 className="font-bold text-slate-900 dark:text-white text-lg font-mono">
                  {activeCustomer.customerId}
                </h4>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  getSegmentColor(activeCustomer.segment).bg
                }`}
              >
                {activeCustomer.segment}
              </span>
            </div>

            <div className="text-xs text-slate-500">
              Location: <span className="text-slate-800 dark:text-slate-200 font-medium">{activeCustomer.customerCity}, {activeCustomer.customerState} (Brazil)</span>
            </div>

            {/* Score Bars (1 to 5) */}
            <div className="space-y-3 pt-2">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Recency Score (R)</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activeCustomer.rScore} / 5 ({activeCustomer.recencyDays} days ago)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${(activeCustomer.rScore / 5) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Frequency Score (F)</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activeCustomer.fScore} / 5 ({activeCustomer.frequency} orders)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${(activeCustomer.fScore / 5) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Monetary Score (M)</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activeCustomer.mScore} / 5 (${parseFloat(activeCustomer.monetary).toFixed(2)})
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${(activeCustomer.mScore / 5) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Tailored Playbook Recommendation */}
            <div className="bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900 p-3.5 rounded-xl space-y-1.5 mt-4">
              <div className="flex items-center space-x-1.5 text-blue-700 dark:text-blue-300 text-xs font-semibold">
                <Sparkles className="w-4 h-4" />
                <span>Next Best Action (CRM Automation)</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeCustomer.recommendedAction}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
