import React, { useState } from 'react';
import { MonthlyCashFlow } from '../../types/finance';
import { formatCompactCurrency, formatCurrency } from '../../utils/formatters';

interface CashFlowBarChartProps {
  data: MonthlyCashFlow[];
  currency?: 'INR' | 'USD' | 'EUR' | 'GBP';
  privacyMode?: boolean;
}

export const CashFlowBarChart: React.FC<CashFlowBarChartProps> = ({
  data,
  currency = 'INR',
  privacyMode = false,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const maxVal = Math.max(...data.flatMap((d) => [d.income, d.expenses])) * 1.15;

  const width = 500;
  const height = 200;
  const paddingX = 30;
  const paddingY = 25;
  const usableWidth = width - paddingX * 2;
  const usableHeight = height - paddingY * 2;
  const groupWidth = usableWidth / data.length;
  const barWidth = 14;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs uppercase tracking-wider text-[#8E9A92]">
          Income vs. Expenses
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#42D392]" />
            <span className="text-[#8E9A92]">Inflow</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F87171]" />
            <span className="text-[#8E9A92]">Outflow</span>
          </div>
        </div>
      </div>

      <div className="relative w-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 select-none">
          {/* Grid lines */}
          {[0, 0.5, 1].map((ratio, i) => {
            const y = paddingY + ratio * usableHeight;
            return (
              <line
                key={i}
                x1={paddingX}
                y1={y}
                x2={width - paddingX}
                y2={y}
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="4 4"
              />
            );
          })}

          {data.map((item, idx) => {
            const groupX = paddingX + idx * groupWidth;
            const incomeHeight = (item.income / maxVal) * usableHeight;
            const expenseHeight = (item.expenses / maxVal) * usableHeight;

            const incomeY = height - paddingY - incomeHeight;
            const expenseY = height - paddingY - expenseHeight;

            const isHovered = hoveredIndex === idx;

            return (
              <g
                key={idx}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                {/* Highlight background pill on hover */}
                {isHovered && (
                  <rect
                    x={groupX + groupWidth / 2 - 24}
                    y={paddingY}
                    width="48"
                    height={usableHeight}
                    rx="8"
                    fill="rgba(255,255,255,0.04)"
                  />
                )}

                {/* Income Bar (Emerald) */}
                <rect
                  x={groupX + groupWidth / 2 - barWidth - 2}
                  y={incomeY}
                  width={barWidth}
                  height={incomeHeight}
                  rx="4"
                  fill="#42D392"
                  className="transition-all duration-300"
                  opacity={isHovered ? 1 : 0.85}
                />

                {/* Expense Bar (Coral) */}
                <rect
                  x={groupX + groupWidth / 2 + 2}
                  y={expenseY}
                  width={barWidth}
                  height={expenseHeight}
                  rx="4"
                  fill="#F87171"
                  className="transition-all duration-300"
                  opacity={isHovered ? 1 : 0.8}
                />

                {/* Month label */}
                <text
                  x={groupX + groupWidth / 2}
                  y={height - 6}
                  fill={isHovered ? '#F5F5F0' : '#8E9A92'}
                  fontSize="11"
                  textAnchor="middle"
                  fontWeight={isHovered ? '600' : '400'}
                >
                  {item.month}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIndex !== null && data[hoveredIndex] && (
          <div
            className="pointer-events-none absolute top-1 px-3 py-1.5 rounded-xl liquid-glass border border-white/15 text-xs shadow-xl transform -translate-x-1/2 z-10"
            style={{
              left: `${((paddingX + hoveredIndex * groupWidth + groupWidth / 2) / width) * 100}%`,
            }}
          >
            <div className="font-semibold text-[#F5F5F0] mb-0.5">
              {data[hoveredIndex].month} 2026
            </div>
            <div className="text-[11px] text-[#42D392] flex items-center justify-between gap-3 tabular-nums">
              <span>Inflow:</span>
              <span>{formatCurrency(data[hoveredIndex].income, currency, privacyMode)}</span>
            </div>
            <div className="text-[11px] text-[#F87171] flex items-center justify-between gap-3 tabular-nums">
              <span>Outflow:</span>
              <span>{formatCurrency(data[hoveredIndex].expenses, currency, privacyMode)}</span>
            </div>
            <div className="text-[10px] text-[#E5A84B] mt-0.5 pt-0.5 border-t border-white/8 flex items-center justify-between">
              <span>Savings Rate:</span>
              <span>{data[hoveredIndex].savingsRate == null ? 'Unavailable' : data[hoveredIndex].savingsRate.toFixed(1) + '%'}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
