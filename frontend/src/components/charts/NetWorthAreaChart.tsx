import React, { useState } from 'react';
import { HistoricalBalancePoint } from '../../types/finance';
import { formatCurrency, formatCompactCurrency } from '../../utils/formatters';

interface NetWorthAreaChartProps {
  data: HistoricalBalancePoint[];
  currency?: 'INR' | 'USD' | 'EUR' | 'GBP';
  privacyMode?: boolean;
}

export const NetWorthAreaChart: React.FC<NetWorthAreaChartProps> = ({
  data,
  currency = 'INR',
  privacyMode = false,
}) => {
  const [activeTimeframe, setActiveTimeframe] = useState<'1M' | '3M' | '6M' | '1Y'>('6M');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Timeframe slice
  const filteredData = React.useMemo(() => {
    if (activeTimeframe === '1M') return data.slice(-2);
    if (activeTimeframe === '3M') return data.slice(-3);
    return data;
  }, [data, activeTimeframe]);

  if (!filteredData || filteredData.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-[#8E9A92]">
        No historical telemetry available
      </div>
    );
  }

  const values = filteredData.map((d) => d.balance);
  const minVal = Math.min(...values) * 0.95;
  const maxVal = Math.max(...values) * 1.05;
  const range = maxVal - minVal || 1;

  // Chart dimensions
  const width = 640;
  const height = 220;
  const paddingX = 40;
  const paddingY = 25;

  const points = filteredData.map((d, index) => {
    const x = paddingX + (index / (filteredData.length - 1 || 1)) * (width - paddingX * 2);
    const y = height - paddingY - ((d.balance - minVal) / range) * (height - paddingY * 2);
    return { x, y, data: d };
  });

  // Construct smooth bezier path
  let pathD = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cpx = (p0.x + p1.x) / 2;
    pathD += ` C ${cpx} ${p0.y}, ${cpx} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  // Area path closing down to baseline
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;

  const hoveredPoint = hoveredIndex !== null ? points[hoveredIndex] : points[points.length - 1];

  return (
    <div className="w-full">
      {/* Chart Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <div className="text-[10px] uppercase font-bold tracking-wider text-[#8E9A92]">
            Historical Trajectory
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-editorial tracking-tight text-[#F5F5F0] tabular-nums mt-0.5">
            {hoveredPoint
              ? formatCurrency(hoveredPoint.data.balance, currency, privacyMode)
              : formatCurrency(values[values.length - 1], currency, privacyMode)}
            <span className="text-xs font-medium text-[#42D392] ml-2.5">
              +{formatPercentage(((values[values.length - 1] - values[0]) / values[0]) * 100)} (6m)
            </span>
          </div>
        </div>

        {/* Liquid pill selector (Reference 3) */}
        <div className="flex items-center gap-1 p-1 liquid-track text-xs">
          {(['1M', '3M', '6M', '1Y'] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => setActiveTimeframe(tf)}
              className={`px-3 py-1 rounded-full transition-all duration-200 select-none cursor-pointer ${
                activeTimeframe === tf
                  ? 'bg-gradient-to-b from-white/20 to-white/8 text-[#F5F5F0] font-bold border border-white/20 shadow-sm'
                  : 'text-[#8E9A92] hover:text-[#F5F5F0]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Container */}
      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-52 sm:h-60 select-none overflow-visible"
        >
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#42D392" stopOpacity="0.25" />
              <stop offset="60%" stopColor="#42D392" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#42D392" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="strokeGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="50%" stopColor="#42D392" />
              <stop offset="100%" stopColor="#6EE7B7" />
            </linearGradient>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#42D392" floodOpacity="0.4" />
            </filter>
          </defs>

          {/* Horizontal grid guide lines */}
          {[0, 0.33, 0.66, 1].map((ratio, i) => {
            const y = paddingY + ratio * (height - paddingY * 2);
            const val = maxVal - ratio * range;
            return (
              <g key={i}>
                <line
                  x1={paddingX}
                  y1={y}
                  x2={width - paddingX}
                  y2={y}
                  stroke="rgba(255,255,255,0.05)"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={width - paddingX + 8}
                  y={y + 3}
                  fill="#8E9A92"
                  fontSize="9"
                  fontFamily="monospace"
                  textAnchor="start"
                  className="tabular-nums opacity-60"
                >
                  {formatCompactCurrency(val, currency, privacyMode)}
                </text>
              </g>
            );
          })}

          {/* Area Fill */}
          <path d={areaD} fill="url(#areaGradient)" />

          {/* Line Stroke */}
          <path
            d={pathD}
            fill="none"
            stroke="url(#strokeGradient)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glow)"
          />

          {/* Interaction points */}
          {points.map((p, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <g
                key={idx}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                {/* Vertical hover indicator line */}
                {isHovered && (
                  <line
                    x1={p.x}
                    y1={paddingY}
                    x2={p.x}
                    y2={height - paddingY}
                    stroke="rgba(66,211,146,0.5)"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Point circle with liquid gloss ring */}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 6 : 4}
                  fill="#0c100e"
                  stroke="#42D392"
                  strokeWidth={isHovered ? 3 : 2}
                  className="transition-all duration-200"
                />

                {/* Larger hover target */}
                <circle cx={p.x} cy={p.y} r="20" fill="transparent" />

                {/* Month label along bottom */}
                <text
                  x={p.x}
                  y={height - 6}
                  fill={isHovered ? '#F5F5F0' : '#8E9A92'}
                  fontSize="11"
                  fontWeight={isHovered ? '600' : '400'}
                  textAnchor="middle"
                  className="transition-colors"
                >
                  {p.data.displayDate}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Dynamic Frosted Tooltip */}
        {hoveredPoint && (
          <div
            className="pointer-events-none absolute -top-1 px-3.5 py-2 rounded-2xl frosted-glass-elevated border border-white/20 text-xs shadow-2xl transition-all duration-150 transform -translate-x-1/2"
            style={{
              left: `${(hoveredPoint.x / width) * 100}%`,
            }}
          >
            <div className="font-bold text-[#F5F5F0] tabular-nums font-editorial">
              {formatCurrency(hoveredPoint.data.balance, currency, privacyMode)}
            </div>
            <div className="text-[10px] text-[#8E9A92] flex items-center gap-1.5 mt-0.5">
              <span>{hoveredPoint.data.displayDate} 2026</span>
              <span>·</span>
              <span className="text-[#42D392] font-semibold">
                +{formatCompactCurrency(hoveredPoint.data.inflow, currency, privacyMode)} inflow
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function formatPercentage(num: number): string {
  return `${num >= 0 ? '+' : ''}${num.toFixed(1)}%`;
}
