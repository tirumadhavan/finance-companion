import React, { useState, useMemo } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { GlassButton } from '../ui/GlassButton';
import { AddGoalModal } from '../modals/AddGoalModal';
import { ContributeGoalModal } from '../modals/ContributeGoalModal';
import { AtmosphericEditorialCard } from '../ui/AtmosphericEditorialCard';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { SavingsGoal } from '../../types/finance';
import {
  Target,
  Plus,
  Coins,
  ShieldCheck,
  Plane,
  Laptop,
  Home,
  Trash2,
  TrendingUp,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

export const SavingsGoalsView: React.FC = () => {
  const { goals, settings, deleteGoal, summary } = useFinance();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [contributingGoal, setContributingGoal] = useState<SavingsGoal | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<'actual' | 'target' | 'projected' | null>(null);

  const handleDeleteGoal = async (g: SavingsGoal) => {
    if (!window.confirm(`Delete goal "${g.title}"? This cannot be undone.`)) return;
    setDeletingId(g.id);
    try {
      await deleteGoal(g.id);
    } finally {
      setDeletingId(null);
    }
  };

  const getGoalIcon = (title: string) => {
    const t = title.toLowerCase();
    if (t.includes('emergency') || t.includes('fund'))
      return <ShieldCheck className="w-5 h-5 text-[#10B981]" />;
    if (t.includes('vacation') || t.includes('trip') || t.includes('travel'))
      return <Plane className="w-5 h-5 text-[#06B6D4]" />;
    if (t.includes('laptop') || t.includes('mac') || t.includes('tech'))
      return <Laptop className="w-5 h-5 text-[#8B5CF6]" />;
    if (t.includes('house') || t.includes('home'))
      return <Home className="w-5 h-5 text-[#E5A84B]" />;
    return <Target className="w-5 h-5 text-[#42D392]" />;
  };

  // Trajectory Calculations based strictly on actual goal values
  const trajectoryData = useMemo(() => {
    if (goals.length === 0) return null;

    const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
    const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);
    const progressPercent = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;

    // Target dates analysis
    const validDates = goals
      .map((g) => (g.targetDate ? new Date(g.targetDate) : null))
      .filter((d): d is Date => d !== null && !isNaN(d.getTime()));

    const latestTargetDate = validDates.length > 0
      ? new Date(Math.max(...validDates.map((d) => d.getTime())))
      : new Date(new Date().getFullYear() + 1, 11, 31);

    // Completion Quarter
    const targetQuarter = `Q${Math.ceil((latestTargetDate.getMonth() + 1) / 3)} ${latestTargetDate.getFullYear()}`;

    // SVG plotting dimensions (width: 300, height: 80)
    // Baseline y=72 (0%), Top y=12 (100%)
    const svgWidth = 300;
    const svgHeight = 80;
    const yBaseline = 72;
    const yTop = 14;
    const yRange = yBaseline - yTop;

    // Current point coordinates
    // X goes from 0 to 140 for actual progress (representing past to today)
    const xToday = totalSaved >= totalTarget ? svgWidth : Math.max(30, Math.min(180, (progressPercent / 100) * 180));
    const yActual = yBaseline - (progressPercent / 100) * yRange;

    // Target point coordinates (Target reaches 100% at end of chart)
    const xTarget = svgWidth;
    const yTarget = yTop;

    // Actual progress path (Solid curve from (0, yBaseline) to (xToday, yActual))
    const cpActualX = xToday / 2;
    const actualPathD = `M 0 ${yBaseline} Q ${cpActualX} ${yBaseline - (yBaseline - yActual) * 0.3}, ${xToday} ${yActual}`;
    const actualAreaD = `${actualPathD} L ${xToday} ${svgHeight} L 0 ${svgHeight} Z`;

    // Target reference line (Straight dashed line from (0, yBaseline) to (xTarget, yTarget))
    const targetPathD = `M 0 ${yBaseline} L ${xTarget} ${yTarget}`;

    // Projected future line from (xToday, yActual) to estimated completion
    let projectedPathD = '';
    let xProjectedEnd = xTarget;
    let yProjectedEnd = yTarget;

    if (totalSaved < totalTarget) {
      // If user has savings rate / velocity, project forward
      projectedPathD = `M ${xToday} ${yActual} Q ${(xToday + xTarget) / 2} ${(yActual + yTarget) / 2}, ${xTarget} ${yTarget}`;
    }

    return {
      totalTarget,
      totalSaved,
      progressPercent,
      targetQuarter,
      targetDateFormatted: latestTargetDate.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
      svgWidth,
      svgHeight,
      xToday,
      yActual,
      actualPathD,
      actualAreaD,
      targetPathD,
      projectedPathD,
      isComplete: progressPercent >= 100,
    };
  }, [goals]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 select-none">
      {/* Header matching Reference Image 2 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold font-editorial text-[#F5F5F0] tracking-tight">
            Financial Goals
          </h2>
          <p className="text-xs text-[#8E9A92] mt-0.5">
            Turn your aspirations into measurable milestones.
          </p>
        </div>

        <GlassButton
          variant="primary"
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Add Goal
        </GlassButton>
      </div>

      {/* Main Grid: Goals List (7 Cols) + Mountain & Chart (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Goals List (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {goals.length === 0 ? (
            <div className="rounded-3xl frosted-glass p-10 border border-white/10 flex flex-col items-center justify-center gap-4 text-center">
              <div className="w-16 h-16 rounded-full bg-[#42D392]/10 border border-[#42D392]/20 flex items-center justify-center">
                <Target className="w-8 h-8 text-[#42D392]/60" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#F5F5F0]">No savings goals yet</p>
                <p className="text-xs text-[#8E9A92] mt-1">Create your first goal to start saving with purpose.</p>
              </div>
              <GlassButton
                variant="primary"
                size="sm"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setIsAddModalOpen(true)}
              >
                Add Your First Goal
              </GlassButton>
            </div>
          ) : (
            goals.map((g) => {
              const percentage = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
              const icon = getGoalIcon(g.title);
              const isDeleting = deletingId === g.id;
              const isComplete = percentage >= 100;

              return (
                <div
                  key={g.id}
                  className={`rounded-3xl frosted-glass p-5 sm:p-6 border transition-all duration-200 space-y-4 group ${
                    isComplete ? 'border-[#10B981]/40' : 'border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-2xl bg-white/6 border border-white/10 flex items-center justify-center shrink-0 shadow-inner">
                        {icon}
                      </div>

                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-[#F5F5F0] tracking-tight">
                          {g.title}
                          {isComplete && (
                            <span className="ml-2 text-[10px] font-semibold text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/30 px-2 py-0.5 rounded-full">
                              Complete
                            </span>
                          )}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-[#8E9A92] mt-0.5">
                          <span className="font-semibold text-[#F5F5F0] tabular-nums">
                            {formatCurrency(g.currentAmount, settings.currency, settings.privacyMode)}
                          </span>
                          <span>/</span>
                          <span className="tabular-nums">
                            {formatCurrency(g.targetAmount, settings.currency, settings.privacyMode)}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#8E9A92]/80 mt-0.5 block">
                          Target: {formatDate(g.targetDate, settings.dateFormat)}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex flex-col items-end gap-2">
                      <span className="text-sm sm:text-base font-bold font-editorial tabular-nums text-[#10B981]">
                        {percentage}%
                      </span>
                      <div className="flex items-center gap-1.5">
                        <GlassButton
                          variant="secondary"
                          size="sm"
                          icon={<Coins className="w-3 h-3 text-[#42D392]" />}
                          onClick={() => setContributingGoal(g)}
                          disabled={isComplete}
                        >
                          Deposit
                        </GlassButton>
                        <button
                          onClick={() => handleDeleteGoal(g)}
                          disabled={isDeleting}
                          title="Delete goal"
                          className="p-1.5 rounded-xl text-[#8E9A92] hover:text-[#F87171] hover:bg-[#F87171]/10 transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Liquid progress track */}
                  <div className="w-full h-2.5 rounded-full bg-white/6 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${percentage}%`,
                        background: 'linear-gradient(90deg, #06B6D4 0%, #10B981 100%)',
                        boxShadow: '0 0 10px rgba(16, 185, 129, 0.5)',
                      }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Side: Mountain Panel + Dynamic Goal Trajectory (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Mountain Card */}
          <AtmosphericEditorialCard
            quote={`Big goals.\nSteady steps.`}
            subtext="Consistent capital allocation accelerates compound long-term wealth."
            heightClass="min-h-[190px]"
          />

          {/* Goal Progress Trajectory Card — Dynamic & Truly Connected */}
          <div className="rounded-3xl frosted-glass p-6 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8E9A92]">
                Goal Progress Trajectory
              </h4>
              {trajectoryData && (
                <span className="text-[11px] font-bold text-[#10B981] bg-[#10B981]/10 px-2 py-0.5 rounded-full border border-[#10B981]/25">
                  {Math.round(trajectoryData.progressPercent)}% Achieved
                </span>
              )}
            </div>

            {trajectoryData ? (
              <>
                {/* Dynamic SVG trajectory chart */}
                <div className="relative w-full h-28 pt-2">
                  <svg
                    viewBox={`0 0 ${trajectoryData.svgWidth} ${trajectoryData.svgHeight}`}
                    className="w-full h-full overflow-visible"
                  >
                    <defs>
                      <linearGradient id="goalGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {/* Target Reference Line (Dashed cyan) */}
                    <path
                      d={trajectoryData.targetPathD}
                      fill="none"
                      stroke="#06B6D4"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                      opacity="0.45"
                    />

                    {/* Actual Progress Area Fill */}
                    <path d={trajectoryData.actualAreaD} fill="url(#goalGrad)" />

                    {/* Actual Progress Solid Stroke */}
                    <path
                      d={trajectoryData.actualPathD}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    {/* Projected Path (Dotted emerald forward) */}
                    {trajectoryData.projectedPathD && (
                      <path
                        d={trajectoryData.projectedPathD}
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        opacity="0.6"
                      />
                    )}

                    {/* Target End Point Node */}
                    <circle
                      cx={trajectoryData.svgWidth}
                      cy={14}
                      r="3.5"
                      fill="#0c100e"
                      stroke="#06B6D4"
                      strokeWidth="2"
                    />

                    {/* Current Progress Node */}
                    <circle
                      cx={trajectoryData.xToday}
                      cy={trajectoryData.yActual}
                      r="4.5"
                      fill="#0c100e"
                      stroke="#10B981"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={trajectoryData.xToday}
                      cy={trajectoryData.yActual}
                      r="8"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="1.5"
                      opacity="0.4"
                      className="animate-ping"
                      style={{ transformOrigin: `${trajectoryData.xToday}px ${trajectoryData.yActual}px` }}
                    />
                  </svg>
                </div>

                {/* Legend & Stats */}
                <div className="flex items-center justify-between text-[11px] text-[#8E9A92] pt-1">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                      <span>Saved: {formatCurrency(trajectoryData.totalSaved, settings.currency, settings.privacyMode)}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#06B6D4] opacity-70" />
                      <span>Target: {formatCurrency(trajectoryData.totalTarget, settings.currency, settings.privacyMode)}</span>
                    </span>
                  </div>
                </div>

                {/* Timeline Target */}
                <div className="flex items-center justify-between text-xs text-[#8E9A92] pt-2 border-t border-white/6">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#8E9A92]" />
                    <span>Target completion timeline:</span>
                  </span>
                  <span className="text-[#10B981] font-semibold">
                    {trajectoryData.isComplete ? 'Complete ✓' : trajectoryData.targetQuarter}
                  </span>
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-xs text-[#8E9A92] space-y-1">
                <Target className="w-6 h-6 mx-auto opacity-30 text-[#42D392]" />
                <p>No active goals to project trajectory.</p>
                <p className="text-[11px] opacity-60">Add a savings goal to start tracking progress.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <AddGoalModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

      <ContributeGoalModal
        isOpen={!!contributingGoal}
        onClose={() => setContributingGoal(null)}
        goal={contributingGoal}
      />
    </div>
  );
};
