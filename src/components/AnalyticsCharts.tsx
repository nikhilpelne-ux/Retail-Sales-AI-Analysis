import React, { useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, Legend, PieChart, Pie
} from "recharts";
import { AlertTriangle, TrendingUp, Trophy, Layers, MapPin, Box } from "lucide-react";
import { RetailRecord } from "../types";

interface AnalyticsChartsProps {
  filteredRecords: RetailRecord[];
}

export default function AnalyticsCharts({ filteredRecords }: AnalyticsChartsProps) {
  const [leaderboardView, setLeaderboardView] = useState<"top" | "bottom">("top");

  // 1. Weekly Trend Aggregation
  const weeklyData = React.useMemo(() => {
    const map: { [week: string]: { netSales: number; targetSales: number } } = {};
    filteredRecords.forEach((r) => {
      if (!map[r.week]) {
        map[r.week] = { netSales: 0, targetSales: 0 };
      }
      map[r.week].netSales += r.netSales;
      map[r.week].targetSales += r.targetSales;
    });

    return Object.entries(map)
      .map(([week, vals]) => ({
        week,
        "Net Sales": Math.round(vals.netSales),
        "Sales Target": Math.round(vals.targetSales)
      }))
      .sort((a, b) => a.week.localeCompare(b.week));
  }, [filteredRecords]);

  // 2. Sales by Region Aggregation
  const regionalData = React.useMemo(() => {
    const map: { [region: string]: number } = {};
    filteredRecords.forEach((r) => {
      map[r.region] = (map[r.region] || 0) + r.netSales;
    });

    const colors = ["#6366f1", "#3b82f6", "#10b981", "#f59e0b", "#ec4899"];
    return Object.entries(map).map(([name, value], idx) => ({
      name,
      value: Math.round(value),
      color: colors[idx % colors.length]
    }));
  }, [filteredRecords]);

  // 3. Category Performance Aggregation
  const categoryData = React.useMemo(() => {
    const map: { [category: string]: { netSales: number; returns: number } } = {};
    filteredRecords.forEach((r) => {
      if (!map[r.category]) {
        map[r.category] = { netSales: 0, returns: 0 };
      }
      map[r.category].netSales += r.netSales;
      map[r.category].returns += r.returnAmount;
    });

    return Object.entries(map)
      .map(([category, vals]) => ({
        category,
        "Net Sales": Math.round(vals.netSales),
        "Returns": Math.round(vals.returns),
        "Return Rate": vals.netSales > 0 ? parseFloat(((vals.returns / vals.netSales) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b["Net Sales"] - a["Net Sales"]);
  }, [filteredRecords]);

  // 4. Store Leaderboard Aggregation (Top & Bottom)
  const storeLeaderboard = React.useMemo(() => {
    const map: { [store: string]: { netSales: number; targetSales: number; region: string; city: string } } = {};
    filteredRecords.forEach((r) => {
      if (!map[r.store]) {
        map[r.store] = { netSales: 0, targetSales: 0, region: r.region, city: r.city };
      }
      map[r.store].netSales += r.netSales;
      map[r.store].targetSales += r.targetSales;
    });

    const stores = Object.entries(map).map(([store, vals]) => {
      const net = Math.round(vals.netSales);
      const target = Math.round(vals.targetSales);
      return {
        store,
        city: vals.city,
        region: vals.region,
        "Net Sales": net,
        "Target Sales": target,
        achievement: target > 0 ? (net / target) * 100 : 0
      };
    });

    const sorted = [...stores].sort((a, b) => b["Net Sales"] - a["Net Sales"]);
    return {
      top: sorted.slice(0, 5),
      bottom: [...stores].sort((a, b) => a.achievement - b.achievement).slice(0, 5)
    };
  }, [filteredRecords]);

  // 5. Stockout Risk Aggregation
  const stockoutRiskData = React.useMemo(() => {
    // List individual store/category items that have High stockout risk
    const highRiskItems = filteredRecords
      .filter((r) => r.stockoutRiskLevel === "High")
      .map((r) => ({
        id: r.id,
        store: r.store,
        category: r.category,
        stockLevel: r.stockLevel,
        netSales: r.netSales
      }))
      .sort((a, b) => a.stockLevel - b.stockLevel)
      .slice(0, 5);

    // Group count of stock risk levels
    const summary = { High: 0, Medium: 0, Low: 0 };
    filteredRecords.forEach((r) => {
      summary[r.stockoutRiskLevel]++;
    });

    const chartData = [
      { name: "High (<15)", count: summary.High, color: "#f43f5e" },
      { name: "Medium (15-39)", count: summary.Medium, color: "#f59e0b" },
      { name: "Low (40+)", count: summary.Low, color: "#10b981" }
    ];

    return { highRiskItems, chartData, summary };
  }, [filteredRecords]);

  const formatYAxis = (val: number) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(0)}k`;
    return `$${val}`;
  };

  const totalSales = regionalData.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="analytics-charts-grid">
      {/* 1. Weekly Performance Trend */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col h-96" id="chart-weekly-trend">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-indigo-600" />
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Weekly Performance Trend</h3>
            <p className="text-xs text-slate-400">Net sales velocity against strategic target lines</p>
          </div>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="targetGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="week" tickLine={false} axisLine={false} style={{ fontSize: "11px", fill: "#94a3b8" }} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={formatYAxis} style={{ fontSize: "11px", fill: "#94a3b8" }} />
              <Tooltip
                formatter={(value: any) => [`$${Number(value).toLocaleString()}`]}
                contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #f1f5f9", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}
              />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: "12px", color: "#64748b" }} />
              <Area type="monotone" dataKey="Net Sales" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#salesGrad)" />
              <Area type="monotone" dataKey="Sales Target" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" fillOpacity={1} fill="url(#targetGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Sales by Region */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col h-96" id="chart-sales-by-region">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-5 h-5 text-indigo-600" />
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Sales Distribution by Region</h3>
            <p className="text-xs text-slate-400">Proportional performance across the five operational zones</p>
          </div>
        </div>
        <div className="flex-1 flex flex-col sm:flex-row items-center justify-center min-h-0 gap-4">
          <div className="w-full sm:w-1/2 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={regionalData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {regionalData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any) => [`$${Number(value).toLocaleString()} (${totalSales > 0 ? ((Number(value) / totalSales) * 100).toFixed(1) : 0}%)`]}
                  contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #f1f5f9" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="w-full sm:w-1/2 flex flex-col gap-2.5 px-2">
            {regionalData.map((item) => {
              const percentage = totalSales > 0 ? (item.value / totalSales) * 100 : 0;
              return (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="font-semibold text-slate-700">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-800 font-mono">${item.value.toLocaleString()}</span>
                    <span className="text-[10px] text-slate-400 ml-1.5">({percentage.toFixed(1)}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Category Performance */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col h-96" id="chart-category-performance">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-5 h-5 text-indigo-600" />
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Product Category Performance</h3>
            <p className="text-xs text-slate-400">Net Sales compared with respective Return Rates</p>
          </div>
        </div>
        <div className="flex-1 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryData} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
              <XAxis type="number" tickFormatter={formatYAxis} tickLine={false} axisLine={false} style={{ fontSize: "11px", fill: "#94a3b8" }} />
              <YAxis dataKey="category" type="category" tickLine={false} axisLine={false} width={100} style={{ fontSize: "11px", fill: "#64748b", fontWeight: 500 }} />
              <Tooltip
                formatter={(value: any, name: any) => [name === "Return Rate" ? `${value}%` : `$${Number(value).toLocaleString()}`, name]}
                contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #f1f5f9" }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="Net Sales" fill="#6366f1" radius={[0, 8, 8, 0]} barSize={16}>
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry["Return Rate"] > 15 ? "#f43f5e" : "#6366f1"} />
                ))}
              </Bar>
              <Bar dataKey="Return Rate" fill="#cbd5e1" radius={[0, 8, 8, 0]} barSize={8} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-[10px] text-slate-400 text-center mt-2">
          💡 Red bar indicates categories with high return rates exceed target thresholds (&gt;15%).
        </p>
      </div>

      {/* 4. Store Leaderboard */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col h-96" id="chart-store-leaderboard">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Store Leaderboard</h3>
              <p className="text-xs text-slate-400">Stores evaluated by sales volume or target achievement</p>
            </div>
          </div>
          <div className="flex bg-slate-50 border border-slate-200/60 rounded-xl p-1">
            <button
              onClick={() => setLeaderboardView("top")}
              className={`px-3 py-1 text-xs rounded-lg font-medium cursor-pointer transition-all ${
                leaderboardView === "top"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Top Sales
            </button>
            <button
              onClick={() => setLeaderboardView("bottom")}
              className={`px-3 py-1 text-xs rounded-lg font-medium cursor-pointer transition-all ${
                leaderboardView === "bottom"
                  ? "bg-white text-rose-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Missed Targets
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
          {storeLeaderboard[leaderboardView].map((item, index) => {
            const percentage = Math.min(100, item.achievement);
            const isHigh = item.achievement >= 100;
            const isCritical = item.achievement < 80;

            return (
              <div key={item.store} className="flex flex-col gap-1.5 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-5 h-5 rounded-md flex items-center justify-center font-bold font-mono text-[10px] ${
                      leaderboardView === "top"
                        ? "bg-indigo-50 text-indigo-600"
                        : "bg-rose-50 text-rose-600"
                    }`}>
                      {index + 1}
                    </span>
                    <div>
                      <span className="font-semibold text-slate-700 block">{item.store}</span>
                      <span className="text-[10px] text-slate-400">{item.city} ({item.region})</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-800 font-mono block">${item["Net Sales"].toLocaleString()}</span>
                    <span className={`text-[10px] font-semibold ${
                      isHigh ? "text-emerald-500" : isCritical ? "text-rose-500 font-medium" : "text-amber-500"
                    }`}>
                      {item.achievement.toFixed(1)}% of target
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-50 rounded-full h-2 overflow-hidden flex">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isHigh
                        ? "bg-emerald-500"
                        : isCritical
                        ? "bg-rose-500"
                        : "bg-amber-500"
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Stockout Risk Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col h-96 lg:col-span-2" id="chart-stockout-risk">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Box className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Inventory Status &amp; Stockout Risk</h3>
              <p className="text-xs text-slate-400">Critical locations with depleted stock levels (&lt;15%)</p>
            </div>
          </div>
          <div className="flex gap-4 text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              High Risk: {stockoutRiskData.summary.High}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Medium Risk: {stockoutRiskData.summary.Medium}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Optimal: {stockoutRiskData.summary.Low}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 flex-1 min-h-0">
          <div className="md:col-span-4 h-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="80%">
              <BarChart data={stockoutRiskData.chartData} barSize={24}>
                <XAxis dataKey="name" style={{ fontSize: "10px", fill: "#64748b" }} tickLine={false} axisLine={false} />
                <YAxis style={{ fontSize: "10px", fill: "#94a3b8" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px" }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {stockoutRiskData.chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="md:col-span-8 flex flex-col h-full overflow-hidden">
            <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase mb-2">
              Highest Risk Store Categories
            </span>
            {stockoutRiskData.highRiskItems.length > 0 ? (
              <div className="flex-1 overflow-y-auto border border-slate-200 rounded-xl overflow-hidden bg-slate-50/30">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/70 text-slate-500 font-semibold border-b border-slate-200">
                      <th className="py-2.5 px-3">Store Outlet</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3 text-right">Stock Level</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-600">
                    {stockoutRiskData.highRiskItems.map((item) => (
                      <tr key={item.id} className="hover:bg-white transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-slate-700">{item.store}</td>
                        <td className="py-2.5 px-3">{item.category}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">{item.stockLevel}%</td>
                        <td className="py-2.5 px-3 text-right">
                          <span className="inline-flex items-center gap-1 text-[10px] bg-rose-50 border border-rose-100 text-rose-600 px-2 py-0.5 rounded-full font-medium">
                            <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                            REORDER
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-xl bg-slate-50/20 text-slate-400 text-center p-4">
                <Box className="w-8 h-8 text-slate-300 mb-1" />
                <p className="text-xs font-semibold text-slate-500">No Critical Stockout Risks Detected</p>
                <p className="text-[10px] text-slate-400 mt-0.5">All items conform to healthy stock buffers (&gt;15%).</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
