"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  Send,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
  TrendingUp,
  BarChart2,
  Tag,
  ArrowRight,
  MessageSquare,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

export function CustomerVoiceView() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Live "Try It" Tester state
  const [inputText, setInputText] = useState(
    "O produto chegou com 12 dias de atraso e a caixa veio totalmente amassada e rasgada."
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [prediction, setPrediction] = useState<any>({
    sentiment: "negative",
    confidence: 0.88,
    probabilities: { positive: 0.05, neutral: 0.07, negative: 0.88 },
    detectedTopic: "Delivery Delay & Logistics",
    cleanedText: "produto chegou dias atraso caixa veio totalmente amassada rasgada",
    keyTokens: ["atraso", "amassada", "rasgada"],
  });

  useEffect(() => {
    fetch("/api/nlp/topics")
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.warn("Failed to load NLP topics", err);
        setLoading(false);
      });
  }, []);

  const handleAnalyze = async (textToTest?: string) => {
    const text = textToTest || inputText;
    if (!text.trim()) return;

    setAnalyzing(true);
    try {
      const res = await fetch("/api/nlp/sentiment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const resData = await res.json();
      setPrediction(resData);
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  const samplePrompts = [
    {
      label: "Delay + Broken Box (PT)",
      text: "O produto chegou com 12 dias de atraso e a caixa veio totalmente amassada e rasgada.",
    },
    {
      label: "Great Experience (PT)",
      text: "Excelente vendedor! Entrega muito rápida e o produto é de ótima qualidade, recomendo a todos.",
    },
    {
      label: "Defective Electronics (EN)",
      text: "The item stopped working after two days. Extremely disappointed with the product defect and cheap plastic.",
    },
    {
      label: "Average / Neutral (PT)",
      text: "Produto razoável pelo valor pago. Nada muito espetacular mas atende ao básico.",
    },
  ];

  return (
    <div className="space-y-6">
      {/* SECTION 1: INTERACTIVE LIVE "TRY IT" TEXT BOX */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-indigo-500" />
              <span>Live Review Sentiment & Complaint Inspector</span>
            </h3>
            <p className="text-xs text-slate-500">
              Type any customer review in Portuguese or English to test real-time inference against the Scikit-learn TF-IDF classifier.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded text-slate-600 dark:text-slate-400">
            API: POST /nlp/sentiment
          </span>
        </div>

        {/* Quick preset prompt pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 text-[11px]">Quick Samples:</span>
          {samplePrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => {
                setInputText(p.text);
                handleAnalyze(p.text);
              }}
              className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Input & Action */}
        <div className="space-y-3">
          <textarea
            rows={3}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Paste customer review here (e.g. 'Produto chegou quebrado e atrasou 10 dias')..."
            className="w-full p-3 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed font-sans"
          />

          <div className="flex justify-end">
            <button
              onClick={() => handleAnalyze()}
              disabled={analyzing || !inputText.trim()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all flex items-center space-x-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Send className={`w-3.5 h-3.5 ${analyzing ? "animate-spin" : ""}`} />
              <span>{analyzing ? "Analyzing Text..." : "Analyze Sentiment & Topic"}</span>
            </button>
          </div>
        </div>

        {/* Inference Result Card */}
        {prediction && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            {/* Predicted Sentiment */}
            <div className="space-y-1">
              <span className="text-slate-400 font-medium">Classified Sentiment</span>
              <div>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                    prediction.sentiment === "positive"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300"
                      : prediction.sentiment === "neutral"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300"
                      : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300"
                  }`}
                >
                  {prediction.sentiment}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 block">
                Confidence: <strong>{(prediction.confidence * 100).toFixed(1)}%</strong>
              </span>
            </div>

            {/* Detected Complaint Theme */}
            <div className="space-y-1">
              <span className="text-slate-400 font-medium">Extracted Root Topic</span>
              <p className="font-semibold text-slate-900 dark:text-white text-xs">
                {prediction.detectedTopic || "N/A (Positive Sentiment)"}
              </p>
              <span className="text-[10px] text-slate-500">From NMF decomposition</span>
            </div>

            {/* Confidence Distribution Bar */}
            <div className="space-y-1 md:col-span-2">
              <span className="text-slate-400 font-medium">Class Probabilities</span>
              <div className="flex items-center space-x-2 text-[11px]">
                <span className="text-emerald-600 font-medium">
                  Pos: {prediction.probabilities?.positive ? (prediction.probabilities.positive * 100).toFixed(0) : "0"}%
                </span>
                <span className="text-blue-600 font-medium">
                  Neu: {prediction.probabilities?.neutral ? (prediction.probabilities.neutral * 100).toFixed(0) : "0"}%
                </span>
                <span className="text-rose-600 font-medium">
                  Neg: {prediction.probabilities?.negative ? (prediction.probabilities.negative * 100).toFixed(0) : "0"}%
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${(prediction.probabilities?.positive || 0) * 100}%` }}
                  title="Positive"
                />
                <div
                  className="bg-blue-500 h-full"
                  style={{ width: `${(prediction.probabilities?.neutral || 0) * 100}%` }}
                  title="Neutral"
                />
                <div
                  className="bg-rose-500 h-full"
                  style={{ width: `${(prediction.probabilities?.negative || 0) * 100}%` }}
                  title="Negative"
                />
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-1">
                Cleaned Tokens: <code className="text-slate-600 dark:text-slate-300 font-mono">{prediction.cleanedText}</code>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Sentiment Distribution Donut */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-semibold text-slate-900 dark:text-white text-base">
              Platform Customer Sentiment Breakdown
            </h3>
            <p className="text-xs text-slate-500">
              Aggregated across 99,224 customer reviews in BigQuery `fact_review_sentiment`
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.sentimentDistribution || [
                    { name: "Positive", value: 64.2, color: "#10b981" },
                    { name: "Neutral", value: 14.8, color: "#3b82f6" },
                    { name: "Negative", value: 21.0, color: "#ef4444" },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {(data?.sentimentDistribution || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color || "#8884d8"} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#1e293b",
                    borderRadius: "8px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                  formatter={(val: any) => [`${val}% of reviews`, "Share"]}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center text-xs">
            <div>
              <span className="text-slate-400">Positive (4-5 ★)</span>
              <p className="font-bold text-emerald-600 text-sm">64.2%</p>
            </div>
            <div>
              <span className="text-slate-400">Neutral (3 ★)</span>
              <p className="font-bold text-blue-600 text-sm">14.8%</p>
            </div>
            <div>
              <span className="text-slate-400">Negative (1-2 ★)</span>
              <p className="font-bold text-rose-600 text-sm">21.0%</p>
            </div>
          </div>
        </div>

        {/* Chart 2: 12-Month Sentiment Trend */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-semibold text-slate-900 dark:text-white text-base">
              Monthly Sentiment Trend & Seasonality
            </h3>
            <p className="text-xs text-slate-500">
              Tracks satisfaction trajectories; notes Black Friday logistics dip in November
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.monthlyTrend || []} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} domain={[10, 75]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#1e293b",
                    borderRadius: "8px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                  formatter={(val: any, name: any) => [`${val}%`, name === "positive" ? "Positive Rate" : "Negative Rate"]}
                />
                <Legend verticalAlign="bottom" height={36} />
                <Line type="monotone" dataKey="positive" stroke="#10b981" strokeWidth={2.5} name="Positive %" />
                <Line type="monotone" dataKey="negative" stroke="#ef4444" strokeWidth={2.5} strokeDasharray="3 3" name="Negative %" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Observation: </span>
            In November (2023-11), negative reviews rose to 24.9% due to holiday shipping carrier congestion, stabilizing back down to 18.3% by February 2024.
          </div>
        </div>
      </div>

      {/* SECTION 3: COMPLAINT THEMES & KEYWORD TAXONOMY */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Complaint Topics Bar Chart & Table */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-semibold text-slate-900 dark:text-white text-base">
              Customer Complaint Themes (NMF Topic Extraction)
            </h3>
            <p className="text-xs text-slate-500">
              Unsupervised decomposition of negative customer reviews into 6 operational friction categories
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.topics || []}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 130, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} horizontal={false} />
                <XAxis type="number" stroke="#64748b" fontSize={10} tickFormatter={(v) => `${v.toLocaleString()}`} />
                <YAxis dataKey="topicName" type="category" stroke="#64748b" fontSize={11} tickLine={false} width={130} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#1e293b",
                    borderRadius: "8px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                  formatter={(val: any) => [`${Number(val).toLocaleString()} reviews`, "Volume"]}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto border-t border-slate-100 dark:border-slate-800 pt-3">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-medium">
                <tr>
                  <th className="py-2 px-3">Complaint Theme</th>
                  <th className="py-2 px-3 text-right">Share (%)</th>
                  <th className="py-2 px-3">Top Characteristic Keywords</th>
                  <th className="py-2 px-3">Action Playbook</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data?.topics || []).map((t: any) => (
                  <tr key={t.topicId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                      {t.topicName}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {t.percentage}%
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                      {Array.isArray(t.topWords) ? t.topWords.join(", ") : ""}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                      {t.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 1 Col: Top Representative Keywords List */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-semibold text-slate-900 dark:text-white text-base">
              Keyword Sentiment Lexicon
            </h3>
            <p className="text-xs text-slate-500">
              TF-IDF weighted tokens driving classification
            </p>
          </div>

          {/* Positive Keywords */}
          <div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center mb-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" /> High-Confidence Positive Words
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(data?.keywordsBySentiment?.positive || []).map((k: any) => (
                <span
                  key={k.word}
                  className="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                >
                  {k.word} ({k.count})
                </span>
              ))}
            </div>
          </div>

          {/* Neutral Keywords */}
          <div>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center mb-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500 mr-1.5" /> Neutral / Indifferent Words
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(data?.keywordsBySentiment?.neutral || []).map((k: any) => (
                <span
                  key={k.word}
                  className="px-2 py-0.5 rounded text-[11px] font-mono bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                >
                  {k.word} ({k.count})
                </span>
              ))}
            </div>
          </div>

          {/* Negative Keywords */}
          <div>
            <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center mb-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 mr-1.5" /> High-Confidence Negative Words
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(data?.keywordsBySentiment?.negative || []).map((k: any) => (
                <span
                  key={k.word}
                  className="px-2 py-0.5 rounded text-[11px] font-mono bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                >
                  {k.word} ({k.count})
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
