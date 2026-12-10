import React, { useState } from 'react';
import { CategorySpendSummary } from '../../types/finance';
import { formatCurrency } from '../../utils/formatters';

interface CategoryBreakdownChartProps {
  categories: CategorySpendSummary[];
  currency?: 'INR' | 'USD' | 'EUR' | 'GBP';
  privacyMode?: boolean;
}

export const CategoryBreakdownChart: React.FC<CategoryBreakdownChartProps> = ({
  categories,
  currency = 'INR',
  privacyMode = false,
}) => {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  if (!categories || categories.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-[#8E9A92]">
        No categorized expenses recorded for this billing cycle.
      </div>
    );
  }

  const topCategories = categories.slice(0, 5);
  const totalAmount = categories.reduce((sum, c) => sum + c.amount, 0);

  return (
    <div className="w-full space-y-4">
      {/* Visual proportional distribution bar */}
      <div className="w-full h-3 rounded-full bg-white/5 overflow-hidden flex p-0.5 gap-0.5 border border-white/8">
        {categories.map((cat, idx) => (
          <div
            key={idx}
            className="h-full rounded-sm transition-all duration-300 cursor-pointer hover:opacity-100"
            style={{
              width: `${Math.max(cat.percentage, 2)}%`,
              backgroundColor: cat.color,
              opacity: hoveredCategory && hoveredCategory !== cat.category ? 0.35 : 0.85,
            }}
            onMouseEnter={() => setHoveredCategory(cat.category)}
            onMouseLeave={() => setHoveredCategory(null)}
            title={`${cat.category}: ${cat.percentage.toFixed(1)}%`}
          />
        ))}
      </div>

      {/* Top Category List */}
      <div className="space-y-2.5">
        {topCategories.map((cat) => {
          const isHovered = hoveredCategory === cat.category;
          return (
            <div
              key={cat.category}
              className={`flex items-center justify-between p-2 rounded-xl transition-colors cursor-pointer ${
                isHovered ? 'bg-white/8' : 'hover:bg-white/4'
              }`}
              onMouseEnter={() => setHoveredCategory(cat.category)}
              onMouseLeave={() => setHoveredCategory(null)}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="text-xs font-medium text-[#F5F5F0] truncate">
                  {cat.category}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                <span className="text-xs font-semibold text-[#F5F5F0]">
                  {formatCurrency(cat.amount, currency, privacyMode)}
                </span>
                <span className="text-[11px] text-[#8E9A92] w-10 text-right">
                  {cat.percentage.toFixed(0)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
