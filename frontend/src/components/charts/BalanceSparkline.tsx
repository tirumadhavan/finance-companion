import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { financeApi } from '../../services/financeApi';
import { Account, Transaction } from '../../types/finance';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { TrendingUp, TrendingDown, Calendar, AlertCircle } from 'lucide-react';

interface BalanceSparklineProps {
  className?: string;
  height?: number;
  isEmpty?: boolean;
  accounts?: Account[];
  transactions?: Transaction[];
  currency?: 'INR' | 'USD' | 'EUR' | 'GBP';
  privacyMode?: boolean;
}

type TimeRange = '7D' | '30D' | '3M' | '6M' | '1Y';

export const BalanceSparkline: React.FC<BalanceSparklineProps> = ({
  className = '',
  height = 130,
  isEmpty = false,
  accounts = [],
  transactions = [],
  currency = 'INR',
  privacyMode = false,
}) => {
  const [timeRange, setTimeRange] = useState<TimeRange>('30D');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { token, isDemoMode } = useAuth();
  const [recorded, setRecorded] = useState<{ owner: string; observations: { date: string; balance_paise: string }[] }>();
  useEffect(() => {
    if (!token || isDemoMode) return;
    const controller = new AbortController();
    financeApi.getInsights<{ observations: { date: string; balance_paise: string }[] }>(
      'balance-history', token, controller.signal
    ).then(({ observations }) => {
      setRecorded({ owner: token, observations });
      setHoveredIndex(null);
    }).catch(() => {
      if (!controller.signal.aborted) setRecorded(undefined);
    });
    return () => controller.abort();
  }, [token, isDemoMode, accounts, transactions]);

  const width = 500;
  const svgHeight = 110;
  const yPaddingTop = 18;
  const yPaddingBottom = 16;
  const usableHeight = svgHeight - yPaddingTop - yPaddingBottom;

  // 1. Current Verified Total Balance across all accounts
  const currentTotalBalance = useMemo(() => {
    return accounts.reduce((sum, a) => {
      if (a.type === 'credit') return sum - Math.abs(a.balance);
      return sum + a.balance;
    }, 0);
  }, [accounts]);

  // Set of internal account IDs to accurately identify internal transfers vs external inflows/outflows
  const internalAccountIds = useMemo(() => {
    return new Set(accounts.map((a) => a.id));
  }, [accounts]);

  // 2. Earliest financial record date in the system
  const earliestDate = useMemo(() => {
    const dates: Date[] = [];
    transactions.forEach((t) => {
      const d = new Date(t.date);
      if (!isNaN(d.getTime())) dates.push(d);
    });
    accounts.forEach((a) => {
      const accWithDate = a as Account & { createdAt?: string };
      if (accWithDate.createdAt) {
        const d = new Date(accWithDate.createdAt);
        if (!isNaN(d.getTime())) dates.push(d);
      }
    });
    if (dates.length === 0) return new Date();
    return new Date(Math.min(...dates.map((d) => d.getTime())));
  }, [transactions, accounts]);

  // 3. Time Series Reconstruction
  const historyData = useMemo(() => {
    if (isEmpty || accounts.length === 0) return null;

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    let numPoints = 14;
    let daysBack = 30;

    if (timeRange === '7D') {
      daysBack = 7;
      numPoints = 7;
    } else if (timeRange === '30D') {
      daysBack = 30;
      numPoints = 15;
    } else if (timeRange === '3M') {
      daysBack = 90;
      numPoints = 18;
    } else if (timeRange === '6M') {
      daysBack = 180;
      numPoints = 20;
    } else if (timeRange === '1Y') {
      daysBack = 365;
      numPoints = 24;
    }

    const rangeStartDate = new Date(today);
    rangeStartDate.setDate(rangeStartDate.getDate() - (daysBack - 1));
    rangeStartDate.setHours(0, 0, 0, 0);

    // Check if range starts before earliest recorded data
    const hasLimitedHistory = earliestDate > rangeStartDate;

    // Generate chronological date points
    const datePoints: Date[] = [];
    const demoStart = Math.min(today.getTime(), Math.max(rangeStartDate.getTime(), earliestDate.getTime()));
    for (let i = 0; isDemoMode && i < numPoints; i++) {
      const d = new Date(demoStart + (i / (numPoints - 1)) * (today.getTime() - demoStart));
      datePoints.push(d);
    }

    // Sort transactions chronologically
    const sortedTxs = [...transactions]
      .filter((t) => !isNaN(new Date(t.date).getTime()))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Backward reconstruction from current balance
    const points: Array<{
      date: Date;
      balance: number;
      deltaVsPrev: number;
      event?: string;
    }> = [];

    datePoints.forEach((pointDate, idx) => {
      // Find all transactions that occurred strictly AFTER pointDate end-of-day
      const endOfPointDay = new Date(pointDate);
      endOfPointDay.setHours(23, 59, 59, 999);

      let balanceAtPoint = currentTotalBalance;

      // Undo every transaction that happened between pointDate and today
      for (let j = sortedTxs.length - 1; j >= 0; j--) {
        const tx = sortedTxs[j];
        const txDate = new Date(tx.date);

        if (txDate > endOfPointDay) {
          if (tx.type === 'income') {
            balanceAtPoint -= tx.amount;
          } else if (tx.type === 'expense') {
            balanceAtPoint += tx.amount;
          } else if (tx.type === 'transfer') {
            // If transfer was internal between two owned accounts, net total balance was unchanged!
            const fromInternal = internalAccountIds.has(tx.accountId);
            const toInternal = tx.toAccountId ? internalAccountIds.has(tx.toAccountId) : false;

            if (fromInternal && !toInternal) {
              // External transfer out -> was an outflow
              balanceAtPoint += tx.amount;
            } else if (!fromInternal && toInternal) {
              // External transfer in -> was an inflow
              balanceAtPoint -= tx.amount;
            }
          }
        }
      }

      // Check for notable event on this specific day
      const startOfDay = new Date(pointDate);
      startOfDay.setHours(0, 0, 0, 0);
      const dayTxs = sortedTxs.filter((t) => {
        const td = new Date(t.date);
        return td >= startOfDay && td <= endOfPointDay;
      });

      let dayEvent: string | undefined = undefined;
      const notable = dayTxs.find((t) => t.amount >= 10000 || t.category === 'Salary & Earnings');
      if (notable) {
        const sign = notable.type === 'income' ? '+' : '-';
        dayEvent = `${notable.merchant || notable.category}: ${sign}${formatCurrency(notable.amount, currency, privacyMode)}`;
      }

      const prevBal = idx > 0 ? points[idx - 1].balance : balanceAtPoint;
      const deltaVsPrev = balanceAtPoint - prevBal;

      points.push({
        date: pointDate,
        balance: balanceAtPoint,
        deltaVsPrev,
        event: dayEvent,
      });
    });

    if (!isDemoMode && recorded?.owner === token) {
      const start = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(rangeStartDate);
      for (const observation of recorded.observations.filter(entry => entry.date >= start)) {
        const balance = Number(observation.balance_paise) / 100;
        points.push({
          date: new Date(observation.date + 'T12:00:00'),
          balance,
          deltaVsPrev: points.length ? balance - points[points.length - 1].balance : 0,
        });
      }
    }
    if (points.length === 0) return null;

    // Net change across selected time period
    const startBalance = points[0].balance;
    const endBalance = points[points.length - 1].balance;
    const periodChange = endBalance - startBalance;
    const periodChangePercent = startBalance !== 0
      ? (periodChange / Math.abs(startBalance)) * 100
      : 0;

    // SVG coordinates normalization
    const balances = points.map((p) => p.balance);
    const minBal = Math.min(...balances);
    const maxBal = Math.max(...balances);
    const balRange = maxBal - minBal || 1;

    const svgPoints = points.map((p, i) => {
      const x = points.length === 1 ? width / 2 : (i / (points.length - 1)) * width;
      // Invert Y (higher balance = lower Y coordinate)
      const normalizedY = (p.balance - minBal) / balRange;
      const y = yPaddingTop + usableHeight * (1 - normalizedY);
      return { ...p, x, y };
    });

    // Smooth cubic bezier path
    let pathD = `M ${svgPoints[0].x} ${svgPoints[0].y}`;
    for (let i = 0; i < svgPoints.length - 1; i++) {
      const p0 = svgPoints[i];
      const p1 = svgPoints[i + 1];
      const cpx = (p0.x + p1.x) / 2;
      pathD += ` C ${cpx} ${p0.y}, ${cpx} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const areaD = `${pathD} L ${width} ${svgHeight} L 0 ${svgHeight} Z`;

    return {
      points: svgPoints,
      pathD,
      areaD,
      periodChange,
      periodChangePercent,
      hasLimitedHistory,
      reliableStartDateFormatted: earliestDate.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    };
  }, [isEmpty, accounts, transactions, timeRange, currentTotalBalance, earliestDate, internalAccountIds, currency, privacyMode, token, isDemoMode, recorded]);

  // Empty state handling
  if (isEmpty || !historyData) {
    return (
      <div className={`relative w-full overflow-hidden select-none py-4 flex flex-col items-center justify-center ${className}`}>
        <svg
          viewBox={`0 0 ${width} 60`}
          className="w-full h-auto overflow-visible"
          style={{ maxHeight: `${height / 2}px` }}
        >
          <line
            x1="0"
            y1="30"
            x2={width}
            y2="30"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeDasharray="6 6"
            strokeWidth="1.5"
          />
        </svg>
        <span className="text-[11px] text-[#8E9A92] -mt-2">
          No recorded balance observations in this range
        </span>
      </div>
    );
  }

  const activePoint = historyData.points[hoveredIndex ?? historyData.points.length - 1] ?? historyData.points[historyData.points.length - 1];
  const isPositiveChange = historyData.periodChange >= 0;

  // Handle pointer tracking across SVG
  const handleMouseMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clientX / rect.width));
    const nearestIdx = Math.round(ratio * (historyData.points.length - 1));
    setHoveredIndex(nearestIdx);
  };

  const handleMouseLeave = () => {
    setHoveredIndex(null);
  };

  return (
    <div className={`relative w-full overflow-hidden select-none space-y-2 ${className}`}>
      {/* Interactive Controls & Performance Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        {/* Period Change Metric */}
        <div className="flex items-center gap-2 text-xs">
          <div
            className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full border text-[11px] ${
              isPositiveChange
                ? 'text-[#10B981] bg-[#10B981]/10 border-[#10B981]/25'
                : 'text-[#F87171] bg-[#F87171]/10 border-[#F87171]/25'
            }`}
          >
            {isPositiveChange ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span>
              {isPositiveChange ? '+' : ''}
              {formatCurrency(historyData.periodChange, currency, privacyMode)}
            </span>
            <span className="opacity-80 font-normal">
              ({isPositiveChange ? '+' : ''}
              {historyData.periodChangePercent.toFixed(1)}%)
            </span>
          </div>
          <span className="text-[10px] text-[#8E9A92]">{historyData.points.length === 1 ? 'One observation' : 'Between observations'}</span>
        </div>

        {/* Time Range Pills */}
        <div className="flex items-center gap-1 p-0.5 rounded-full bg-white/5 border border-white/10 text-[11px]">
          {(['7D', '30D', '3M', '6M', '1Y'] as TimeRange[]).map((tr) => (
            <button
              key={tr}
              aria-pressed={timeRange === tr}
              onClick={() => {
                setTimeRange(tr);
                setHoveredIndex(null);
              }}
              className={`px-2.5 py-0.5 rounded-full font-medium transition-all duration-200 cursor-pointer ${
                timeRange === tr
                  ? 'bg-[#10B981] text-[#0c100e] font-bold shadow-sm'
                  : 'text-[#8E9A92] hover:text-[#F5F5F0]'
              }`}
            >
              {tr}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Interactive Chart */}
      <div className="relative pt-2" ref={containerRef}>
        <svg
          viewBox={`0 0 ${width} ${svgHeight}`}
          className="w-full h-auto overflow-visible cursor-crosshair"
          style={{ maxHeight: `${height}px` }}
          tabIndex={0}
          role="img"
          aria-label="Balance observations. Use arrow keys to inspect values."
          onPointerMove={handleMouseMove}
          onPointerDown={handleMouseMove}
          onPointerLeave={handleMouseLeave}
          onKeyDown={event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const offset = event.key === 'ArrowLeft' ? -1 : 1;
            setHoveredIndex(index => Math.min(historyData.points.length - 1, Math.max(0, (index ?? historyData.points.length - 1) + offset)));
          }}
        >
          <defs>
            {/* Glowing Area Fill */}
            <linearGradient id="sparklineArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#42D392" stopOpacity="0.28" />
              <stop offset="70%" stopColor="#42D392" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#42D392" stopOpacity="0" />
            </linearGradient>

            {/* Stroke Glow Gradient */}
            <linearGradient id="sparklineStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#22C55E" />
              <stop offset="60%" stopColor="#42D392" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>

            {/* Filter for subtle neon blur */}
            <filter id="sparklineGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#42D392" floodOpacity="0.5" />
            </filter>
          </defs>

          {/* Area Fill */}
          <path d={historyData.areaD} fill="url(#sparklineArea)" />

          {/* Smooth Neon Curve */}
          <path
            d={historyData.pathD}
            fill="none"
            stroke="url(#sparklineStroke)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#sparklineGlow)"
          />

          {/* Significant Event Markers */}
          {historyData.points.map((pt, i) => {
            if (!pt.event) return null;
            return (
              <g key={`event-${i}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="3.5"
                  fill="#E5A84B"
                  stroke="#0c100e"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}

          {/* Interactive Inspection Guide Line & Node */}
          {activePoint && (
            <g className="transition-all duration-150">
              <line
                x1={activePoint.x}
                y1={0}
                x2={activePoint.x}
                y2={svgHeight}
                stroke="rgba(255, 255, 255, 0.2)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="4.5"
                fill="#0c100e"
                stroke="#42D392"
                strokeWidth="2.5"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="9"
                fill="none"
                stroke="#42D392"
                strokeWidth="1.5"
                opacity="0.4"
                className="animate-ping"
                style={{ transformOrigin: `${activePoint.x}px ${activePoint.y}px` }}
              />
            </g>
          )}
        </svg>

        {/* Floating Tooltip Card */}
        {activePoint && (
          <div
            className="absolute top-1 pointer-events-none transition-all duration-150 z-20"
            style={{
              left: `${Math.max(10, Math.min(80, (activePoint.x / width) * 100))}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <div className="bg-[#121915]/90 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-1.5 shadow-xl text-center space-y-0.5 min-w-[130px]">
              <div className="text-[10px] text-[#8E9A92] flex items-center justify-center gap-1">
                <Calendar className="w-2.5 h-2.5" />
                <span>{activePoint.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
              </div>
              <div className="text-xs font-bold font-editorial text-[#F5F5F0] tabular-nums">
                {formatCurrency(activePoint.balance, currency, privacyMode)}
              </div>
              {activePoint.deltaVsPrev !== 0 && (
                <div
                  className={`text-[9px] font-semibold tabular-nums ${
                    activePoint.deltaVsPrev > 0 ? 'text-[#10B981]' : 'text-[#F87171]'
                  }`}
                >
                  {activePoint.deltaVsPrev > 0 ? '+' : ''}
                  {formatCurrency(activePoint.deltaVsPrev, currency, privacyMode)} vs prior
                </div>
              )}
              {activePoint.event && (
                <div className="text-[9px] text-[#E5A84B] font-medium border-t border-white/10 pt-0.5 mt-0.5 truncate max-w-[160px]">
                  ★ {activePoint.event}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Honest Data Completeness Notice if Range Exceeds Available Records */}
      {isDemoMode && historyData.hasLimitedHistory && (
        <div className="flex items-center gap-1.5 text-[10px] text-[#8E9A92]/70 pt-0.5 px-1">
          <AlertCircle className="w-3 h-3 shrink-0 text-[#06B6D4]" />
          <span>Demo activity starts {historyData.reliableStartDateFormatted}.</span>
        </div>
      )}
    </div>
  );
};
