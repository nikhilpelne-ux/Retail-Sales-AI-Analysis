import React from "react";
import { DollarSign, Percent, TrendingUp, RefreshCw, ShoppingBag } from "lucide-react";
import { RetailKPIs, RetailRecord } from "../types";

interface KPICardsGridProps {
  filteredRecords: RetailRecord[];
}

export default function KPICardsGrid({ filteredRecords }: KPICardsGridProps) {
  // Compute KPIs
  const kpis: RetailKPIs = React.useMemo(() => {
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

    return {
      netSales,
      targetSales,
      targetAchievement: targetSales > 0 ? (netSales / targetSales) * 100 : 0,
      avgTransactionValue: transactionCount > 0 ? netSales / transactionCount : 0,
      returnRate: netSales > 0 ? (returnAmount / netSales) * 100 : 0,
      discountRate: grossSales > 0 ? (discountAmount / grossSales) * 100 : 0,
      totalTransactions: transactionCount,
      totalDiscount: discountAmount,
      totalReturn: returnAmount,
      grossSales
    };
  }, [filteredRecords]);

  const formatCurrency = (val: number) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(2)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(1)}k`;
    return `$${val.toFixed(0)}`;
  };

  const cards = [
    {
      id: "kpi-net-sales",
      title: "Net Sales",
      value: formatCurrency(kpis.netSales),
      subtitle: `Gross: ${formatCurrency(kpis.grossSales)}`,
      icon: DollarSign,
      color: "from-indigo-500 to-blue-500",
      bgLight: "bg-indigo-50/40 text-indigo-600",
      tooltip: "Gross Sales minus discount allocations."
    },
    {
      id: "kpi-target-achievement",
      title: "Target Achievement",
      value: `${kpis.targetAchievement.toFixed(1)}%`,
      subtitle: `Target: ${formatCurrency(kpis.targetSales)}`,
      icon: TrendingUp,
      color: kpis.targetAchievement >= 100 ? "from-emerald-500 to-teal-500" : "from-amber-500 to-orange-500",
      bgLight: kpis.targetAchievement >= 100 ? "bg-emerald-50/40 text-emerald-600" : "bg-amber-50/40 text-amber-600",
      tooltip: "Net Sales achieved relative to target expectations.",
      isProgress: true,
      progressVal: kpis.targetAchievement
    },
    {
      id: "kpi-atv",
      title: "Avg Transaction Value",
      value: `$${kpis.avgTransactionValue.toFixed(2)}`,
      subtitle: `${kpis.totalTransactions.toLocaleString()} orders`,
      icon: ShoppingBag,
      color: "from-sky-500 to-indigo-500",
      bgLight: "bg-sky-50/40 text-sky-600",
      tooltip: "Average spend per checkout transaction (ATV)."
    },
    {
      id: "kpi-return-rate",
      title: "Customer Return Rate",
      value: `${kpis.returnRate.toFixed(2)}%`,
      subtitle: `Refunded: ${formatCurrency(kpis.totalReturn)}`,
      icon: RefreshCw,
      color: kpis.returnRate > 10 ? "from-rose-500 to-red-500" : "from-emerald-500 to-teal-500",
      bgLight: kpis.returnRate > 10 ? "bg-rose-50/40 text-rose-600" : "bg-emerald-50/40 text-emerald-600",
      tooltip: "Returns as a percentage of Net Sales. Target: < 8%"
    },
    {
      id: "kpi-discount-rate",
      title: "Average Discount Rate",
      value: `${kpis.discountRate.toFixed(2)}%`,
      subtitle: `Discounted: ${formatCurrency(kpis.totalDiscount)}`,
      icon: Percent,
      color: "from-violet-500 to-purple-500",
      bgLight: "bg-violet-50/40 text-violet-600",
      tooltip: "Discounts granted as a percentage of gross value."
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" id="kpi-bento-grid">
      {cards.map((card) => {
        const IconComponent = card.icon;
        return (
          <div
            key={card.id}
            id={card.id}
            className="relative bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition-shadow flex flex-col justify-between group overflow-hidden"
          >
            {/* Top Row */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 tracking-wide uppercase">
                {card.title}
              </span>
              <div className={`p-2 rounded-xl transition-colors ${card.bgLight}`}>
                <IconComponent className="w-4 h-4" />
              </div>
            </div>

            {/* Value & Subtitle */}
            <div className="mt-1">
              <span className="text-2xl font-bold text-slate-800 tracking-tight font-mono">
                {card.value}
              </span>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                {card.subtitle}
              </p>
            </div>

            {/* Target Progress Bar */}
            {card.isProgress && (
              <div className="mt-4 w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${card.color} rounded-full transition-all duration-500`}
                  style={{ width: `${Math.min(100, card.progressVal)}%` }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
