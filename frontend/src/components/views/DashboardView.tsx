import React from 'react';
import { useFinance } from '../../context/FinanceContext';
import { GlassCard } from '../ui/GlassCard';
import './workspace.css';
import { BalanceSparkline } from '../charts/BalanceSparkline';
import { MonthlySpendingDonut } from '../charts/MonthlySpendingDonut';
import { AtmosphericEditorialCard } from '../ui/AtmosphericEditorialCard';
import { formatCurrency, formatRelativeDate } from '../../utils/formatters';
import {
  TrendingUp,
  Plus,
  ArrowRightLeft,
  PieChart,
  WalletCards,
  Target,
  ChevronRight,
  CheckCircle2,
  Utensils,
  Briefcase,
  Zap,
  ShoppingBag,
  Film,
  Building,
  AlertCircle,
} from 'lucide-react';

export const DashboardView: React.FC = () => {
  const {
    summary,
    accounts,
    transactions,
    bills,
    goals,
    settings,
    setActiveTab,
    setIsAddTxModalOpen,
    dataError,
    refreshData,
  } = useFinance();

  // Dynamic values derived directly from user data
  const totalBalance = summary.totalNetWorth;
  const monthlySpending = summary.monthlyExpenses;

  // Dynamic spending categories for donut chart
  const spendingSlices = React.useMemo(() => {
    return summary.categoryBreakdown.map((item) => ({
      label: item.category,
      amount: item.amount,
      percentage: Math.round(item.percentage),
      color: item.color,
    }));
  }, [summary.categoryBreakdown]);

  // Category icon mapping for recent transactions
  const getTransactionIcon = (merchant: string, category: string, type: string) => {
    const m = merchant.toLowerCase();
    if (m.includes('zomato') || m.includes('swiggy') || category.includes('Food')) {
      return (
        <div className="w-9 h-9 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/30 flex items-center justify-center text-[#EF4444] shrink-0 shadow-sm">
          <Utensils className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'income' || m.includes('salary')) {
      return (
        <div className="w-9 h-9 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981] shrink-0 shadow-sm">
          <Briefcase className="w-4 h-4" />
        </div>
      );
    }
    if (m.includes('electricity') || m.includes('bescom') || category.includes('Utilities')) {
      return (
        <div className="w-9 h-9 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B] shrink-0 shadow-sm">
          <Zap className="w-4 h-4" />
        </div>
      );
    }
    if (m.includes('amazon') || category.includes('Shopping')) {
      return (
        <div className="w-9 h-9 rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#8B5CF6] shrink-0 shadow-sm">
          <ShoppingBag className="w-4 h-4" />
        </div>
      );
    }
    if (m.includes('netflix') || category.includes('Entertainment')) {
      return (
        <div className="w-9 h-9 rounded-full bg-[#E11D48]/15 border border-[#E11D48]/30 flex items-center justify-center text-[#E11D48] shrink-0 shadow-sm">
          <Film className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-9 h-9 rounded-full bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-[#06B6D4] shrink-0 shadow-sm">
        <Building className="w-4 h-4" />
      </div>
    );
  };

  // Bank badge icon color mapping
  const getBankBadgeStyle = (name: string, institution: string) => {
    const text = (name + institution).toLowerCase();
    if (text.includes('hdfc')) return { bg: 'bg-[#004C8F]', text: 'HDFC', circle: 'bg-[#ED232A]' };
    if (text.includes('icici')) return { bg: 'bg-[#B02A30]', text: 'ICICI', circle: 'bg-[#F58220]' };
    if (text.includes('axis')) return { bg: 'bg-[#861F41]', text: 'AXIS', circle: 'bg-[#97144D]' };
    if (text.includes('sbi')) return { bg: 'bg-[#0082C6]', text: 'SBI', circle: 'bg-[#2995D4]' };
    return { bg: 'bg-[#1e2924]', text: 'BANK', circle: 'bg-[#42D392]' };
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20 select-none">
      <section className="workspace-banner dashboard-banner">
        <div className="workspace-banner-copy">
          <h1>Your financial overview</h1>
          <p>Review your balances, check what’s due, and see how much room you have for your next move.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="workspace-primary" onClick={() => setIsAddTxModalOpen(true)}><Plus size={16} /> Add transaction</button>
            <button className="workspace-secondary" onClick={() => setActiveTab('insights')}><TrendingUp size={16} /> Open Insights</button>
          </div>
        </div>
      </section>
      <section aria-label="Financial shortcuts" className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Spending this month', value: summary.hasMonthlyHistory ? formatCurrency(monthlySpending, settings.currency, settings.privacyMode) : 'No recorded history', tab: 'budgets', icon: PieChart },
          { label: 'Unpaid bills', value: String(bills.filter(bill => !bill.isPaidThisPeriod).length), tab: 'bills', icon: WalletCards },
          { label: 'Goals in progress', value: String(goals.filter(goal => goal.currentAmount < goal.targetAmount).length), tab: 'goals', icon: Target },
        ].map(({ label, value, icon: Icon, tab }) => (
          <button className="workspace-shortcut" key={tab} onClick={() => setActiveTab(tab)}>
            <span className="workspace-icon"><Icon size={17} aria-hidden="true" /></span>
            <span><span className="block text-xs text-emerald-100/65">{label}</span><strong className="text-sm text-white">{value}</strong></span>
            <ChevronRight size={17} className="ml-auto text-emerald-200" aria-hidden="true" />
          </button>
        ))}
      </section>

      {/* Data Error Banner */}
      {dataError && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 text-sm text-rose-300 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>Could not load live financial data: {dataError}</span>
          </div>
          <button
            onClick={() => refreshData()}
            className="px-3 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-medium rounded-lg transition-colors shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* 
        ROW 1: TOTAL BALANCE (with Wave Sparkline) + MONTHLY SPENDING (Radial Donut)
      */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Total Balance Card (7 Cols) */}
        <div className="lg:col-span-7 rounded-3xl frosted-glass-elevated p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
          <div className="space-y-2 relative z-10">
            <span className="text-xs uppercase font-semibold tracking-wider text-[#8E9A92] block">
              Total Balance
            </span>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-editorial text-[#F5F5F0] tracking-tight tabular-nums">
                {formatCurrency(totalBalance, settings.currency, settings.privacyMode)}
              </span>

              {/* Dynamic badge based on actual account data */}
              {accounts.length > 0 ? (
                <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/25 px-2.5 py-0.5 rounded-full">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{summary.savingsRate != null ? `${Math.round(summary.savingsRate)}%` : '—'}</span>
                  <span className="text-[#8E9A92] text-[10px] font-normal ml-0.5">
                    {'savings rate'}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1 text-xs font-medium text-[#8E9A92] bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-full">
                  <span>No accounts linked</span>
                </div>
              )}
            </div>
          </div>

          {/* Integrated Dynamic Wave Sparkline Chart */}
          <div className="pt-4 relative z-0">
            <BalanceSparkline
              height={130}
              isEmpty={accounts.length === 0}
              accounts={accounts}
              transactions={transactions}
              currency={settings.currency}
              privacyMode={settings.privacyMode}
            />
          </div>
        </div>

        {/* Monthly Spending Donut Card (5 Cols) */}
        <div className="lg:col-span-5 rounded-3xl frosted-glass p-6 sm:p-7 border border-white/10 shadow-[0_16px_40px_rgba(0,0,0,0.4)]">
          <MonthlySpendingDonut
            totalAmount={monthlySpending}
            slices={spendingSlices}
            currency={settings.currency}
            privacyMode={settings.privacyMode}
            onViewDetails={() => setActiveTab('budgets')}
          />
        </div>
      </div>

      {/* 
        ROW 2: ACCOUNTS LIST + QUICK ACTIONS
      */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Accounts Card (7 Cols) */}
        <div className="lg:col-span-7 rounded-3xl frosted-glass p-6 sm:p-7 border border-white/10 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#F5F5F0] tracking-tight">
              Accounts
            </h3>
            <button
              onClick={() => setActiveTab('accounts')}
              className="text-xs text-[#06B6D4] hover:text-[#42D392] transition-colors font-medium cursor-pointer inline-flex items-center gap-1"
            >
              <span>View all</span>
              <span>→</span>
            </button>
          </div>

          {/* 3 Horizontal Bank Cards Grid matching Reference 1 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {accounts.slice(0, 3).map((acc) => {
              const badge = getBankBadgeStyle(acc.name, acc.institution);
              return (
                <div
                  key={acc.id}
                  onClick={() => setActiveTab('accounts')}
                  className="rounded-2xl p-4 bg-[#141b17]/70 border border-white/8 hover:border-white/20 transition-all duration-300 hover:translate-y-[-2px] hover:shadow-[0_12px_24px_rgba(0,0,0,0.5)] cursor-pointer flex flex-col justify-between min-h-[110px]"
                >
                  <div className="flex items-start justify-between">
                    {/* Bank Circular Icon Badge */}
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[10px] text-white shadow-sm ${badge.circle}`}
                      >
                        {badge.text.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#F5F5F0] truncate">
                          {acc.institution}
                        </div>
                        <div className="text-[10px] text-[#8E9A92] truncate capitalize">
                          {acc.type} Account
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="text-sm sm:text-base font-bold font-editorial text-[#F5F5F0] tabular-nums">
                      {formatCurrency(acc.balance, settings.currency, settings.privacyMode)}
                    </span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#42D392]/80 shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Actions (5 Cols) */}
        <div className="lg:col-span-5 rounded-3xl frosted-glass p-6 sm:p-7 border border-white/10 flex flex-col justify-between">
          <h3 className="text-sm font-bold text-[#F5F5F0] tracking-tight mb-3">
            Quick Actions
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* + Add Transaction */}
            <button
              onClick={() => setIsAddTxModalOpen(true)}
              className="flex items-center justify-between px-3.5 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/8 hover:border-[#42D392]/40 transition-all duration-200 text-xs font-medium text-[#F5F5F0] cursor-pointer group shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#42D392]/15 border border-[#42D392]/30 flex items-center justify-center text-[#42D392] group-hover:scale-105 transition-transform">
                  <Plus className="w-3.5 h-3.5" />
                </div>
                <span>Add Transaction</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[#8E9A92] group-hover:text-[#42D392] transition-colors" />
            </button>

            {/* ⇄ Transfer Money */}
            <button
              onClick={() => setActiveTab('accounts')}
              className="flex items-center justify-between px-3.5 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/8 hover:border-[#06B6D4]/40 transition-all duration-200 text-xs font-medium text-[#F5F5F0] cursor-pointer group shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-[#06B6D4] group-hover:scale-105 transition-transform">
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                </div>
                <span>Transfer Money</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[#8E9A92] group-hover:text-[#06B6D4] transition-colors" />
            </button>

            {/* 📊 Set Budget */}
            <button
              onClick={() => setActiveTab('budgets')}
              className="flex items-center justify-between px-3.5 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/8 hover:border-[#F59E0B]/40 transition-all duration-200 text-xs font-medium text-[#F5F5F0] cursor-pointer group shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B] group-hover:scale-105 transition-transform">
                  <PieChart className="w-3.5 h-3.5" />
                </div>
                <span>Set Budget</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[#8E9A92] group-hover:text-[#F59E0B] transition-colors" />
            </button>

            {/* 🎯 Create Goal */}
            <button
              onClick={() => setActiveTab('goals')}
              className="flex items-center justify-between px-3.5 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/8 hover:border-[#A855F7]/40 transition-all duration-200 text-xs font-medium text-[#F5F5F0] cursor-pointer group shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#A855F7]/15 border border-[#A855F7]/30 flex items-center justify-center text-[#A855F7] group-hover:scale-105 transition-transform">
                  <Target className="w-3.5 h-3.5" />
                </div>
                <span>Create Goal</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[#8E9A92] group-hover:text-[#A855F7] transition-colors" />
            </button>
          </div>
        </div>
      </div>

      {/* 
        ROW 3: RECENT TRANSACTIONS + ATMOSPHERIC EDITORIAL MOUNTAIN CARD
      */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Transactions (7 Cols) */}
        <div className="lg:col-span-7 rounded-3xl frosted-glass p-6 sm:p-7 border border-white/10 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#F5F5F0] tracking-tight">
              Recent Transactions
            </h3>
            <button
              onClick={() => setActiveTab('transactions')}
              className="text-xs text-[#06B6D4] hover:text-[#42D392] transition-colors font-medium cursor-pointer inline-flex items-center gap-1"
            >
              <span>View all</span>
              <span>→</span>
            </button>
          </div>

          {/* List matching Reference 1 */}
          <div className="space-y-3">
            {transactions.slice(0, 4).map((tx) => {
              const isIncome = tx.type === 'income';
              const icon = getTransactionIcon(tx.merchant, tx.category, tx.type);

              return (
                <div
                  key={tx.id}
                  onClick={() => setActiveTab('transactions')}
                  className="flex items-center justify-between p-2.5 rounded-2xl hover:bg-white/5 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {icon}
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-[#F5F5F0] truncate group-hover:text-[#42D392] transition-colors">
                        {tx.merchant}
                      </div>
                      <div className="text-[11px] text-[#8E9A92] truncate">
                        {tx.category}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 pl-2">
                    <div
                      className={`text-xs sm:text-sm font-bold tabular-nums ${
                        isIncome ? 'text-[#10B981]' : 'text-[#F5F5F0]'
                      }`}
                    >
                      {isIncome ? '+' : '-'} {formatCurrency(tx.amount, settings.currency, settings.privacyMode)}
                    </div>
                    <div className="text-[10px] text-[#8E9A92] mt-0.5">
                      {formatRelativeDate(tx.date)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Motivational Mountain Panel (5 Cols) */}
        <div className="lg:col-span-5">
          <AtmosphericEditorialCard
            quote={`Small steps\ntoday, big freedom\ntomorrow.`}
            subtext="Review your recorded accounts and activity."
            heightClass="h-full min-h-[220px]"
          />
        </div>
      </div>
    </div>
  );
};
