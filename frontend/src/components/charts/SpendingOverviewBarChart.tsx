import React, { useState, useMemo } from 'react';
import { formatCurrency } from '../../utils/formatters';
import { Transaction } from '../../types/finance';

interface SpendingOverviewBarChartProps {
  currency?: 'INR' | 'USD' | 'EUR' | 'GBP';
  privacyMode?: boolean;
  transactions?: Transaction[];
}

export const SpendingOverviewBarChart: React.FC<SpendingOverviewBarChartProps> = ({
  currency = 'INR',
  privacyMode = false,
  transactions = [],
}) => {
  const [timeframe, setTimeframe] = useState<'Week' | 'Month' | 'Year'>('Month');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  // Filter only expense transactions
  const expenses = useMemo(() => transactions.filter((t) => t.type === 'expense'), [transactions]);

  // Compute bar data from real transactions based on timeframe
  const barData = useMemo(() => {
    if (expenses.length === 0) return [];

    const now = new Date();
    let filtered: Transaction[];
    let groupFn: (d: Date) => string;

    if (timeframe === 'Week') {
      // Last 7 days
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 6);
      filtered = expenses.filter((t) => new Date(t.date) >= weekAgo);
      groupFn = (d) => d.toLocaleDateString('en-US', { weekday: 'short' });
    } else if (timeframe === 'Month') {
      // Current month, grouped by ~5-day buckets
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      filtered = expenses.filter((t) => new Date(t.date) >= startOfMonth);
      groupFn = (d) => {
        const day = d.getDate();
        // Group into buckets: 01-05, 06-10, 11-15, 16-20, 21-25, 26-31
        const bucket = Math.min(Math.ceil(day / 5), 6);
        const labels = ['01', '06', '11', '16', '21', '26'];
        return labels[bucket - 1];
      };
    } else {
      // Year — group by month
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      filtered = expenses.filter((t) => new Date(t.date) >= startOfYear);
      groupFn = (d) => d.toLocaleDateString('en-US', { month: 'short' });
    }

    const groups: Record<string, number> = {};
    filtered.forEach((t) => {
      const label = groupFn(new Date(t.date));
      groups[label] = (groups[label] || 0) + t.amount;
    });

    return Object.entries(groups).map(([label, amount]) => ({ label, amount }));
  }, [expenses, timeframe]);

  // Compute category breakdown from real expenses
  const categories = useMemo(() => {
    if (expenses.length === 0) return [];

    const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
    const categoryMap: Record<string, number> = {};
    expenses.forEach((t) => {
      categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
    });

    const colorMap: Record<string, string> = {
      'Food & Dining': '#F87171',
      'Transportation': '#38BDF8',
      'Shopping & Lifestyle': '#EC4899',
      'Utilities & Services': '#E5A84B',
      'Entertainment': '#A855F7',
      'Housing & Rent': '#F97316',
      'Health & Fitness': '#10B981',
      'Education & Books': '#06B6D4',
      'Tech, Cloud & Tools': '#8B5CF6',
      'Salary & Earnings': '#22C55E',
      'Investments & Returns': '#3B82F6',
      'Savings & Transfers': '#14B8A6',
      'Other': '#64748B',
    };

    return Object.entries(categoryMap)
      .map(([name, amount]) => ({
        name,
        percent: Math.round((amount / totalExpense) * 100),
        color: colorMap[name] || '#64748B',
      }))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 6);
  }, [expenses]);

  const maxAmount = barData.length > 0 ? Math.max(...barData.map((b) => b.amount)) * 1.15 : 1;

  // Empty state when no transactions
  if (expenses.length === 0) {
    return (
      <div className="space-y-6 select-none">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#F5F5F0] tracking-tight">
            Spending Overview
          </h3>
        </div>
        <div className="py-10 text-center space-y-2">
          <div className="text-3xl opacity-40">📊</div>
          <p className="text-xs text-[#8E9A92]">No expense transactions yet.</p>
          <p className="text-[11px] text-[#8E9A92]/60">
            Add transactions to see your spending breakdown.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 select-none">
      {/* Header with Timeframe Toggles */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#F5F5F0] tracking-tight">
          Spending Overview
        </h3>

        {/* Liquid Capsule Switcher */}
        <div className="flex items-center gap-1 p-1 liquid-track text-xs">
          {(['Week', 'Month', 'Year'] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all duration-200 cursor-pointer ${
                timeframe === tf
                  ? 'bg-gradient-to-b from-white/20 to-white/8 text-[#F5F5F0] font-bold border border-white/20 shadow-sm'
                  : 'text-[#8E9A92] hover:text-[#F5F5F0]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Vertical Bar Chart */}
      <div className="relative pt-6 pb-2">
        <div className="h-40 flex items-end justify-between gap-2.5 px-2">
          {barData.map((bar, idx) => {
            const heightPercent = (bar.amount / maxAmount) * 100;
            const isHovered = hoveredBar === idx;

            return (
              <div
                key={bar.label}
                className="flex-1 flex flex-col items-center gap-2 group cursor-pointer"
                onMouseEnter={() => setHoveredBar(idx)}
                onMouseLeave={() => setHoveredBar(null)}
              >
                {/* Tooltip on hover */}
                <div
                  className={`text-[10px] font-mono tabular-nums text-[#38BDF8] transition-opacity duration-200 ${
                    isHovered ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {formatCurrency(bar.amount, currency, privacyMode)}
                </div>

                {/* Bar Pillar with glowing top cap */}
                <div className="w-full max-w-[20px] h-32 bg-white/5 rounded-t-md relative flex items-end overflow-hidden">
                  <div
                    className="w-full rounded-t-md transition-all duration-500 ease-out"
                    style={{
                      height: `${heightPercent}%`,
                      background: isHovered
                        ? 'linear-gradient(180deg, #38BDF8 0%, #0D9488 100%)'
                        : 'linear-gradient(180deg, #2DD4BF 0%, #115E59 100%)',
                      boxShadow: isHovered ? '0 0 12px rgba(56, 189, 248, 0.6)' : 'none',
                    }}
                  />
                </div>

                {/* Day label */}
                <span
                  className={`text-[10px] font-medium transition-colors ${
                    isHovered ? 'text-[#F5F5F0]' : 'text-[#8E9A92]'
                  }`}
                >
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Breakdown Progress */}
      <div className="space-y-3 pt-3 border-t border-white/8">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#8E9A92]">
          Categories
        </h4>

        <div className="space-y-2.5">
          {categories.map((cat) => (
            <div key={cat.name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-[#F5F5F0] font-medium">{cat.name}</span>
                </div>
                <span className="text-[#8E9A92] tabular-nums font-semibold">
                  {cat.percent}%
                </span>
              </div>

              {/* Progress bar track */}
              <div className="w-full h-1.5 rounded-full bg-white/6 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${cat.percent}%`,
                    backgroundColor: cat.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
