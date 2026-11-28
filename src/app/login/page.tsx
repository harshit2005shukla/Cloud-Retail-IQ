"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Cloud, Lock, Mail, AlertCircle, ArrowRight, CheckCircle2, Shield, User } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@cloudretail.iq");
  const [password, setPassword] = useState("Admin@123456");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed. Please check credentials.");
      }

      // Store auth session
      if (typeof window !== "undefined") {
        localStorage.setItem("cloudretail_token", data.access_token);
        localStorage.setItem("cloudretail_user", JSON.stringify({
          email: data.email,
          name: data.name,
          role: data.role,
        }));
      }

      router.push("/");
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRole = (role: "admin" | "analyst") => {
    if (role === "admin") {
      setEmail("admin@cloudretail.iq");
      setPassword("Admin@123456");
    } else {
      setEmail("analyst@cloudretail.iq");
      setPassword("Analyst@123456");
    }
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex p-3 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl text-white shadow-lg shadow-blue-500/20 mb-3">
          <Cloud className="w-8 h-8" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          CloudRetail <span className="text-blue-600 dark:text-blue-400">IQ</span>
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Sign in to access Cloud Sales Analytics, BigQuery DW & ML Models
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white dark:bg-slate-900 py-8 px-6 sm:px-10 shadow-xl border border-slate-200 dark:border-slate-800 rounded-2xl">
          {/* Quick Demo Credential Selectors */}
          <div className="mb-6 p-3.5 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-100 dark:border-blue-900">
            <span className="text-xs font-semibold text-blue-900 dark:text-blue-300 block mb-2">
              Select Demo Role (Quick Autofill):
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleSelectRole("admin")}
                className={`p-2 rounded-lg border font-medium text-left flex items-center justify-between transition-all ${
                  email.includes("admin")
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                }`}
              >
                <div>
                  <div className="font-bold">Admin</div>
                  <div className="text-[10px] opacity-80">Full permissions + Retrain</div>
                </div>
                <Shield className="w-4 h-4 ml-1" />
              </button>

              <button
                type="button"
                onClick={() => handleSelectRole("analyst")}
                className={`p-2 rounded-lg border font-medium text-left flex items-center justify-between transition-all ${
                  email.includes("analyst")
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                }`}
              >
                <div>
                  <div className="font-bold">Analyst</div>
                  <div className="text-[10px] opacity-80">Read-only analytics</div>
                </div>
                <User className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg text-xs text-rose-700 dark:text-rose-300 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md shadow-blue-500/20 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              <span>{loading ? "Authenticating..." : "Sign In with JWT"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              &larr; Back to Dashboard Preview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
