import React, { useState } from 'react';
import { formatCurrency } from '../../utils/formatters';

interface SpendingCategorySlice {
  label: string;
  percentage: number;
  amount: number;
  color: string;
}

interface MonthlySpendingDonutProps {
  totalAmount?: number;
  currency?: 'INR' | 'USD' | 'EUR' | 'GBP';
  privacyMode?: boolean;
  onViewDetails?: () => void;
  slices?: SpendingCategorySlice[];
}

export const MonthlySpendingDonut: React.FC<MonthlySpendingDonutProps> = ({
  totalAmount = 0,
  currency = 'INR',
  privacyMode = false,
  onViewDetails,
  slices = [],
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // SVG Ring Geometry
  const size = 150;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Compute accumulated dashoffsets
  let accumulatedPercent = 0;

  return (
    <div className="flex flex-col h-full justify-between select-none">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-bold text-[#F5F5F0] tracking-tight">
          Monthly Spending
        </h3>
      </div>

      <div className="flex items-center justify-between gap-4 my-auto">
        {/* SVG Donut Ring with Center Total */}
        <div className="relative w-[150px] h-[150px] shrink-0 flex items-center justify-center">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="transform -rotate-90 overflow-visible"
          >
            {/* Background Track Ring */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="rgba(255, 255, 255, 0.05)"
              strokeWidth={strokeWidth}
              fill="transparent"
            />

            {/* Slices */}
            {slices.map((slice, i) => {
              const strokeDasharray = `${(slice.percentage / 100) * circumference} ${circumference}`;
              const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
              accumulatedPercent += slice.percentage;

              const isHovered = hoveredIdx === i;

              return (
                <circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={slice.color}
                  strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-300 cursor-pointer"
                  style={{
                    filter: isHovered ? `drop-shadow(0 0 6px ${slice.color})` : 'none',
                    opacity: hoveredIdx !== null && !isHovered ? 0.45 : 1,
                  }}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              );
            })}
          </svg>

          {/* Central Figure */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
            <span className="text-[10px] text-[#8E9A92] uppercase font-semibold tracking-wider">
              {hoveredIdx !== null ? slices[hoveredIdx].label : 'Total'}
            </span>
            <span className="text-base sm:text-lg font-bold font-editorial text-[#F5F5F0] tabular-nums tracking-tight">
              {hoveredIdx !== null
                ? formatCurrency(slices[hoveredIdx].amount, currency, privacyMode)
                : formatCurrency(totalAmount, currency, privacyMode)}
            </span>
          </div>
        </div>

        {/* Legend List */}
        {slices.length === 0 ? (
          <div className="flex-1 text-center py-6">
            <p className="text-xs text-[#8E9A92]">No expense activity this month</p>
          </div>
        ) : (
          <div className="flex-1 space-y-2">
            {slices.map((slice, i) => {
              const isHovered = hoveredIdx === i;
              return (
                <div
                  key={slice.label}
                  className={`flex items-center justify-between text-xs transition-colors cursor-pointer p-1 rounded-lg ${
                    isHovered ? 'bg-white/8 text-[#F5F5F0]' : 'text-[#8E9A92] hover:text-[#F5F5F0]'
                  }`}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate font-medium">{slice.label}</span>
                  </div>
                  <span className="font-semibold tabular-nums ml-2 text-[#F5F5F0]">
                    {slice.percentage}%
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Link */}
      {onViewDetails && (
        <div className="text-right pt-2 border-t border-white/6 mt-2">
          <button
            onClick={onViewDetails}
            className="text-xs text-[#06B6D4] hover:text-[#42D392] transition-colors font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <span>View details</span>
            <span>→</span>
          </button>
        </div>
      )}
    </div>
  );
};
