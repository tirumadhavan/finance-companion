import React, { useState, useMemo } from "react";
import { PredictiveInsights } from './PredictiveInsights';
import { useFinance } from "../../context/FinanceContext";
import { AtmosphericEditorialCard } from "../ui/AtmosphericEditorialCard";
import { formatCurrency } from "../../utils/formatters";
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  Utensils,
  ShoppingBag,
  Zap,
  Film,
  Building,
  Lightbulb,
  ArrowRight,
  PiggyBank,
  AlertCircle,
} from "lucide-react";

const CATEGORY_COLORS: Record<string, { icon: string; bg: string; border: string; hex: string }> = {
  "Food & Dining": { icon: "text-[#EF4444]", bg: "bg-[#EF4444]/15", border: "border-[#EF4444]/30", hex: "#EF4444" },
  "Shopping & Lifestyle": { icon: "text-[#F472B6]", bg: "bg-[#F472B6]/15", border: "border-[#F472B6]/30", hex: "#F472B6" },
  "Utilities & Services": { icon: "text-[#F59E0B]", bg: "bg-[#F59E0B]/15", border: "border-[#F59E0B]/30", hex: "#F59E0B" },
  Entertainment: { icon: "text-[#8B5CF6]", bg: "bg-[#8B5CF6]/15", border: "border-[#8B5CF6]/30", hex: "#8B5CF6" },
  "Housing & Rent": { icon: "text-[#42D392]", bg: "bg-[#42D392]/15", border: "border-[#42D392]/30", hex: "#42D392" },
  Transportation: { icon: "text-[#E5A84B]", bg: "bg-[#E5A84B]/15", border: "border-[#E5A84B]/30", hex: "#E5A84B" },
};

function getCategoryIcon(category: string): React.ReactNode {
  if (category.includes("Food")) return <Utensils className="w-6 h-6" />;
  if (category.includes("Shopping")) return <ShoppingBag className="w-6 h-6" />;
  if (category.includes("Utilities")) return <Zap className="w-6 h-6" />;
  if (category.includes("Entertainment")) return <Film className="w-6 h-6" />;
  if (category.includes("Housing")) return <Building className="w-6 h-6" />;
  return <ShoppingBag className="w-6 h-6" />;
}

export const InsightsView: React.FC = () => {
  const { summary, settings, setActiveTab, transactions } = useFinance();
  const [activeFilter, setActiveFilter] = useState<"spending" | "savings" | "trends" | "all">("spending");

  const topCategory = summary.categoryBreakdown[0] ?? null;

  const observation = topCategory
    ? `${topCategory.category} accounted for ${Math.round(topCategory.percentage)}% of recorded spending this month.`
    : null;

  const monthlyTrend = summary.monthlyCashFlows.map(row => ({ label: row.month, total: row.expenses }));
  const maxMonthly = Math.max(...monthlyTrend.map((m) => m.total), 1);
  const topCatColors = topCategory
    ? (CATEGORY_COLORS[topCategory.category] ?? { icon: "text-[#42D392]", bg: "bg-[#42D392]/15", border: "border-[#42D392]/30" })
    : { icon: "text-[#42D392]", bg: "bg-[#42D392]/15", border: "border-[#42D392]/30" };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      <PredictiveInsights />
      <div>
        <h2 className="text-xl sm:text-2xl font-bold font-editorial text-[#F5F5F0] tracking-tight">
          Insights
        </h2>
        <p className="text-xs text-[#8E9A92] mt-0.5">
          Get personalized insights for better decisions.
        </p>
      </div>

      <div className="flex items-center gap-1.5 p-1 liquid-track text-xs w-fit">
        {(["spending", "savings", "trends", "all"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveFilter(tab)}
            className={`px-4 py-1.5 rounded-full font-medium capitalize transition-all duration-200 cursor-pointer ${
              activeFilter === tab
                ? "bg-[#10B981] text-[#0c100e] font-bold shadow-sm"
                : "text-[#8E9A92] hover:text-[#F5F5F0]"
            }`}
          >
            {tab === "all" ? "All Insights" : tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 7 cols */}
        <div className="lg:col-span-7 space-y-6">
          {/* Monthly Spending Bar Chart */}
          <div className="rounded-3xl frosted-glass-elevated p-6 sm:p-7 border border-white/12 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#F5F5F0]">Monthly Spending Trend</h3>
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#8E9A92] bg-white/6 border border-white/10 px-2.5 py-0.5 rounded-full">
                <span>Last 6 months</span>
              </div>
            </div>

            {maxMonthly <= 1 ? (
              <div className="h-44 flex flex-col items-center justify-center gap-2 text-xs text-[#8E9A92]">
                <PiggyBank className="w-8 h-8 opacity-40" />
                <span>No spending data yet. Add transactions to see your trend.</span>
              </div>
            ) : (
              <div className="h-44 flex items-end gap-2 pt-2">
                {monthlyTrend.map((m, i) => {
                  const heightPct = (m.total / maxMonthly) * 100;
                  const isLatest = i === monthlyTrend.length - 1;
                  return (
                    <div key={m.label} className="flex-1 flex flex-col items-center gap-1.5">
                      <div className="w-full relative group" style={{ height: "132px" }}>
                        <div
                          className={`absolute bottom-0 w-full rounded-t-lg transition-all duration-700 ${
                            isLatest
                              ? "bg-gradient-to-t from-[#10B981] to-[#06B6D4]"
                              : "bg-white/12 group-hover:bg-white/20"
                          }`}
                          style={{ height: `${Math.max(4, heightPct)}%` }}
                        />
                        {m.total > 0 && (
                          <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-nowrap bg-[#1a2420] border border-white/15 rounded-lg px-2 py-1 text-[10px] text-[#F5F5F0] font-semibold shadow-lg">
                            {formatCurrency(m.total, settings.currency, settings.privacyMode)}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-[#8E9A92]">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recorded spending */}
          <div className="rounded-3xl frosted-glass p-6 border border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#10B981]">
              <Sparkles className="w-4 h-4" />
              <span>Spending calculation</span>
            </div>

            {observation ? (
              <>
                <p
                  className="text-xs sm:text-sm text-[#F5F5F0] leading-relaxed"
                >{observation}</p>
                <div className="pt-2 flex items-center justify-between text-xs">
                  <span className="text-[#8E9A92]">Calculated from your active transaction records</span>
                  <button
                    onClick={() => setActiveTab("budgets")}
                    className="text-[#06B6D4] hover:text-[#42D392] transition-colors font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Adjust Budget</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 text-xs text-[#8E9A92] py-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Add transactions to generate personalized insights.</span>
              </div>
            )}
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl frosted-glass p-4 border border-white/10 space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-[#8E9A92] font-semibold">Monthly Income</span>
              <div className="text-lg font-bold font-editorial text-[#10B981] tabular-nums">
                {formatCurrency(summary.monthlyIncome, settings.currency, settings.privacyMode)}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[#8E9A92]">
                <TrendingUp className="w-3 h-3 text-[#10B981]" />
                <span>This month</span>
              </div>
            </div>
            <div className="rounded-2xl frosted-glass p-4 border border-white/10 space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-[#8E9A92] font-semibold">Monthly Expenses</span>
              <div className="text-lg font-bold font-editorial text-[#F87171] tabular-nums">
                {formatCurrency(summary.monthlyExpenses, settings.currency, settings.privacyMode)}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[#8E9A92]">
                <TrendingDown className="w-3 h-3 text-[#F87171]" />
                <span>This month</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: 5 cols */}
        <div className="lg:col-span-5 space-y-6">
          {/* Top Category */}
          <div className="rounded-3xl frosted-glass p-6 border border-white/10 space-y-4">
            <h3 className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92]">
              Top Spending Category
            </h3>

            {topCategory ? (
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${topCatColors.icon} ${topCatColors.bg} ${topCatColors.border}`}>
                  {getCategoryIcon(topCategory.category)}
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#F5F5F0]">{topCategory.category}</h4>
                  <div className="text-xl font-bold font-editorial text-[#F5F5F0] tabular-nums mt-0.5">
                    {formatCurrency(topCategory.amount, settings.currency, settings.privacyMode)}
                  </div>
                </div>
                <div className="ml-auto text-right shrink-0">
                  <span className="text-lg font-bold font-editorial text-[#EF4444]">
                    {Math.round(topCategory.percentage)}%
                  </span>
                  <span className="block text-[10px] text-[#8E9A92]">of total spend</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-4 text-xs text-[#8E9A92]">
                <Lightbulb className="w-6 h-6 opacity-40" />
                <span>No spending data for this month yet.</span>
              </div>
            )}

            {summary.categoryBreakdown.length > 1 && (
              <div className="space-y-2 pt-2 border-t border-white/8">
                {summary.categoryBreakdown.slice(0, 4).map((item) => {
                  const colors = CATEGORY_COLORS[item.category] ?? { icon: "text-[#42D392]" };
                  return (
                    <div key={item.category} className="flex items-center gap-2 text-xs">
                      <div
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[#8E9A92] flex-1 truncate">{item.category}</span>
                      <span className={`font-semibold tabular-nums ${colors.icon}`}>
                        {formatCurrency(item.amount, settings.currency, settings.privacyMode)}
                      </span>
                      <span className="text-[#8E9A92] w-8 text-right">
                        {Math.round(item.percentage)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Savings Rate */}
          <div className="rounded-2xl frosted-glass p-5 border border-white/10 space-y-3">
            <h3 className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92]">Savings Rate</h3>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold font-editorial text-[#10B981]">
                {summary.savingsRate == null ? '—' : Math.round(summary.savingsRate) + '%'}
              </span>
              <span className="text-xs text-[#8E9A92] pb-1">of income saved</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(100, Math.max(0, summary.savingsRate ?? 0))}%`,
                  background: "linear-gradient(90deg, #06B6D4 0%, #10B981 100%)",
                }}
              />
            </div>
            <p className="text-[10px] text-[#8E9A92]">Target: ≥20% savings rate for healthy financial growth.</p>
          </div>

          <AtmosphericEditorialCard
            quote={`Better insights.\nBigger dreams.`}
            subtext="Data-driven financial clarity leads to confident decisions."
            heightClass="min-h-[200px]"
          />
        </div>
      </div>
    </div>
  );
};
