import React, { useState, useEffect } from "react";
import { Sparkles, Loader2, Download, Copy, Check, RotateCcw, AlertCircle } from "lucide-react";
import { RetailRecord, RetailKPIs } from "../types";

interface InsightsPanelProps {
  filteredRecords: RetailRecord[];
  allRecords: RetailRecord[];
}

export default function InsightsPanel({ filteredRecords, allRecords }: InsightsPanelProps) {
  const [insights, setInsights] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Loading steps animation
  const loadingSteps = [
    "Consulting AI Retail Advisor...",
    "Aggregating regional performance indices...",
    "Calculating product return rates & anomalies...",
    "Drafting action-oriented business summaries..."
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % loadingSteps.length);
      }, 1800);
    }
    return () => clearInterval(interval);
  }, [loading]);

  // Aggregate current metrics to pass to Gemini
  const metricsPayload = React.useMemo(() => {
    // KPIs
    let grossSales = 0;
    let discountAmount = 0;
    let netSales = 0;
    let targetSales = 0;
    let transactionCount = 0;
    let returnAmount = 0;

    filteredRecords.forEach((r) => {
      grossSales += r.grossSales;
      discountAmount += r.discountAmount;
      netSales += r.netSales;
      targetSales += r.targetSales;
      transactionCount += r.transactionCount;
      returnAmount += r.returnAmount;
    });

    const kpis = {
      netSales,
      targetSales,
      targetAchievement: targetSales > 0 ? (netSales / targetSales) * 100 : 0,
      avgTransactionValue: transactionCount > 0 ? netSales / transactionCount : 0,
      returnRate: netSales > 0 ? (returnAmount / netSales) * 100 : 0,
      discountRate: grossSales > 0 ? (discountAmount / grossSales) * 100 : 0
    };

    // Region performance
    const regMap: { [region: string]: { sales: number; target: number } } = {};
    filteredRecords.forEach((r) => {
      if (!regMap[r.region]) regMap[r.region] = { sales: 0, target: 0 };
      regMap[r.region].sales += r.netSales;
      regMap[r.region].target += r.targetSales;
    });
    const regionalPerformance = Object.entries(regMap).map(([region, v]) => ({
      region,
      netSales: Math.round(v.sales),
      targetSales: Math.round(v.target),
      achievementPct: v.target > 0 ? parseFloat(((v.sales / v.target) * 100).toFixed(1)) : 0
    }));

    // Category performance
    const catMap: { [cat: string]: { sales: number; returns: number } } = {};
    filteredRecords.forEach((r) => {
      if (!catMap[r.category]) catMap[r.category] = { sales: 0, returns: 0 };
      catMap[r.category].sales += r.netSales;
      catMap[r.category].returns += r.returnAmount;
    });
    const categoryPerformance = Object.entries(catMap).map(([category, v]) => ({
      category,
      netSales: Math.round(v.sales),
      returnRatePct: v.sales > 0 ? parseFloat(((v.returns / v.sales) * 100).toFixed(1)) : 0
    }));

    // Top underperforming stores (missing target significantly)
    const storeMap: { [store: string]: { sales: number; target: number; city: string; region: string } } = {};
    filteredRecords.forEach((r) => {
      if (!storeMap[r.store]) storeMap[r.store] = { sales: 0, target: 0, city: r.city, region: r.region };
      storeMap[r.store].sales += r.netSales;
      storeMap[r.store].target += r.targetSales;
    });
    const bottomStores = Object.entries(storeMap)
      .map(([store, v]) => ({
        store,
        city: v.city,
        region: v.region,
        netSales: Math.round(v.sales),
        targetSales: Math.round(v.target),
        achievementPct: v.target > 0 ? parseFloat(((v.sales / v.target) * 100).toFixed(1)) : 0
      }))
      .filter(s => s.achievementPct < 95)
      .sort((a, b) => a.achievementPct - b.achievementPct)
      .slice(0, 4);

    // Stockout risks
    const stockoutRisks = filteredRecords
      .filter(r => r.stockoutRiskLevel === "High")
      .map(r => ({
        store: r.store,
        category: r.category,
        stockLevel: r.stockLevel
      }))
      .slice(0, 4);

    return {
      kpis,
      regionalPerformance,
      categoryPerformance,
      bottomStores,
      stockoutRisks
    };
  }, [filteredRecords]);

  // Request Gemini Insights
  const generateInsights = async () => {
    setLoading(true);
    setLoadingStep(0);
    setError(null);
    try {
      const response = await fetch("/api/gemini/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(metricsPayload)
      });
      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }
      setInsights(data.insights || "No insight generated.");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to contact backend services. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Run initial insight generation
  useEffect(() => {
    generateInsights();
  }, [filteredRecords]); // re-trigger whenever active filters slice changes!

  const handleCopy = () => {
    if (!insights) return;
    navigator.clipboard.writeText(insights);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!insights) return;
    const blob = new Blob([insights], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "retail_sales_executive_summary.txt");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Beautiful Regex-based custom inline Markdown formatter
  const renderMarkdown = (text: string): React.ReactNode => {
    const lines = text.split("\n");
    return (
      <div className="space-y-3 text-xs text-slate-300">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (trimmed.startsWith("###")) {
            return (
              <h4 key={idx} className="text-xs font-bold text-indigo-300 mt-4 mb-2 tracking-wide uppercase border-l-2 border-indigo-500 pl-2">
                {trimmed.replace(/^###\s*/, "")}
              </h4>
            );
          }
          if (trimmed.startsWith("##")) {
            return (
              <h3 key={idx} className="text-sm font-bold text-indigo-400 mt-5 mb-2.5 flex items-center gap-2">
                {trimmed.replace(/^##\s*/, "")}
              </h3>
            );
          }
          if (trimmed.startsWith("#")) {
            return (
              <h2 key={idx} className="text-sm font-extrabold text-white mt-5 mb-3">
                {trimmed.replace(/^#\s*/, "")}
              </h2>
            );
          }
          if (trimmed.startsWith("-") || trimmed.startsWith("*")) {
            const content = trimmed.replace(/^[-*]\s*/, "");
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="text-indigo-400 mt-1 flex-shrink-0 font-mono text-xs">•</span>
                <p className="flex-1 leading-relaxed text-slate-300">{parseInlineStyles(content)}</p>
              </div>
            );
          }
          if (/^\d+\./.test(trimmed)) {
            const content = trimmed.replace(/^\d+\.\s*/, "");
            const num = trimmed.match(/^\d+/)?.[0] || "1";
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="font-bold text-indigo-400 font-mono text-xs mt-0.5">{num}.</span>
                <p className="flex-1 leading-relaxed text-slate-300">{parseInlineStyles(content)}</p>
              </div>
            );
          }
          if (trimmed === "") {
            return <div key={idx} className="h-1" />;
          }
          return <p key={idx} className="leading-relaxed text-slate-300">{parseInlineStyles(trimmed)}</p>;
        })}
      </div>
    );
  };

  const parseInlineStyles = (text: string): React.ReactNode[] => {
    // Splitting by **bold** text
    const parts = text.split(/(\*\*.*?\*\*)/);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        const inner = part.slice(2, -2);
        let colorClass = "text-white font-bold";
        if (/best|region|win|high|top|lead/i.test(inner)) {
          colorClass = "text-emerald-300 font-bold";
        } else if (/miss|worst|risk|fail|drop|underperform/i.test(inner)) {
          colorClass = "text-rose-300 font-bold";
        } else if (/warning|caution|attention|target/i.test(inner)) {
          colorClass = "text-amber-300 font-semibold";
        }
        return (
          <strong key={i} className={`${colorClass} bg-white/5 border border-white/10 px-1 py-0.5 rounded`}>
            {inner}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 shadow-xl p-6 flex flex-col gap-4" id="insights-panel-card">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-600 rounded-lg text-white shadow-md shadow-indigo-900/30">
            <Sparkles className="w-4 h-4 text-indigo-300" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-white flex items-center gap-1">
              AI Business Advisor
            </h2>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest">Sleek Intelligence Core</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {insights && !loading && (
            <>
              <button
                onClick={handleCopy}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title="Copy to clipboard"
                id="btn-copy-insights"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={handleDownload}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title="Download report (.txt)"
                id="btn-download-insights"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            onClick={generateInsights}
            disabled={loading}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-indigo-300 hover:text-white hover:bg-indigo-600/30 disabled:text-slate-500 border border-white/10 rounded-lg transition-all cursor-pointer disabled:cursor-not-allowed"
            id="btn-generate-insights"
          >
            <RotateCcw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            Re-Analyze
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-center bg-white/5 rounded-xl border border-white/10 border-dashed" id="insights-loading">
          <Loader2 className="w-7 h-7 text-indigo-400 animate-spin mb-3" />
          <p className="text-xs font-semibold text-indigo-200 animate-pulse">{loadingSteps[loadingStep]}</p>
          <p className="text-[10px] text-slate-400 mt-1">Analyzing cross-regional segments and inventory risk</p>
        </div>
      ) : error ? (
        <div className="p-4 flex items-start gap-3 bg-rose-950/40 border border-rose-900/50 rounded-xl text-rose-200" id="insights-error">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-400" />
          <div>
            <p className="text-xs font-bold">In-Transit Sync Fail</p>
            <p className="text-[10px] mt-1 text-rose-300">{error}</p>
            <button
              onClick={generateInsights}
              className="mt-2.5 text-[10px] font-bold bg-white/10 text-white hover:bg-white/20 border border-white/10 px-2 py-1 rounded-lg transition-colors cursor-pointer"
            >
              Re-establish Connection
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 max-h-[300px] overflow-y-auto" id="insights-content">
            {renderMarkdown(insights)}
          </div>

          {/* Leaderboard Segment in sidebar matching Design HTML mockups */}
          <div className="pt-4 border-t border-white/10">
            <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Live Outlet Leaders</h5>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300">1. Western Hub (Seattle)</span>
                <span className="text-indigo-300 font-mono font-bold">Top Target</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300">2. Eastern Hub (New York)</span>
                <span className="text-indigo-300 font-mono font-bold">Top Sales</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300">3. Central Hub (Denver)</span>
                <span className="text-indigo-300 font-mono font-bold">Stable Growth</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
