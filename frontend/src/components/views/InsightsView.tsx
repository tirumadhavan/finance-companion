import React, { useState } from 'react';
import { ArrowUpRight, ChartNoAxesCombined, PieChart, Target } from 'lucide-react';
import { PredictiveInsights } from './PredictiveInsights';
import { CategoryBreakdownChart } from '../charts/CategoryBreakdownChart';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency } from '../../utils/formatters';
import './workspace.css';

const filters = ['All insights', 'Spending', 'Savings', 'Trends'] as const;

export function InsightsView() {
  const { summary, settings, goals, setActiveTab } = useFinance();
  const [filter, setFilter] = useState<(typeof filters)[number]>('All insights');
  const [selectedMonth, setSelectedMonth] = useState<string>();
  const money = (amount: number) => formatCurrency(amount, settings.currency, settings.privacyMode);
  const selected = summary.monthlyCashFlows.find(row => `${row.month} ${row.year}` === selectedMonth)
    ?? summary.monthlyCashFlows.at(-1);
  const maximum = Math.max(1, ...summary.monthlyCashFlows.map(row => row.expenses));

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-20">
      <header className="workspace-banner insights-banner">
        <div className="workspace-banner-copy">
          <h1>Financial insights</h1>
          <p>Explore your spending patterns, upcoming costs, and savings scenarios.</p>
        </div>
      </header>
      <PredictiveInsights />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter insights">
        {filters.map(item => <button key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}
          className={filter === item ? 'workspace-primary' : 'workspace-secondary'}>{item}</button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {(filter === 'All insights' || filter === 'Spending') && (
          <section className="rounded-3xl frosted-glass border border-white/10 p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><PieChart size={19} className="text-emerald-300" /> Spending by category</h2>
            <p className="mt-1 text-sm text-white/65">{summary.hasMonthlyHistory ? money(summary.monthlyExpenses) + ' recorded this month' : 'No recorded history this month'}</p>
            <div className="mt-5"><CategoryBreakdownChart categories={summary.categoryBreakdown} currency={settings.currency} privacyMode={settings.privacyMode} /></div>
            <button className="workspace-secondary mt-5" onClick={() => setActiveTab('budgets')}>View budgets <ArrowUpRight size={16} /></button>
          </section>
        )}
        {(filter === 'All insights' || filter === 'Trends') && (
          <section className="rounded-3xl frosted-glass border border-white/10 p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><ChartNoAxesCombined size={19} className="text-emerald-300" /> Spending trend</h2>
            {selected ? <>
              <p className="mt-1 text-sm text-white/65" aria-live="polite">{selected.month} {selected.year} · {money(selected.expenses)} recorded spending</p>
              <div className="workspace-months" aria-label="Select a month">
                {summary.monthlyCashFlows.map(row => {
                  const label = `${row.month} ${row.year}`;
                  return <button type="button" key={label} aria-label={label + ', ' + money(row.expenses)} aria-pressed={selected === row}
                    onClick={() => setSelectedMonth(label)}>
                    <i style={{ height: `${Math.max(3, row.expenses / maximum * 88)}%` }} aria-hidden="true" />
                    <span>{row.month}</span>
                  </button>;
                })}
              </div>
            </> : <p className="mt-4 text-sm text-white/65">Add transactions to see your monthly spending trend.</p>}
          </section>
        )}
        {(filter === 'All insights' || filter === 'Savings') && (
          <section className="rounded-3xl frosted-glass border border-white/10 p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Target size={19} className="text-emerald-300" /> Savings and goals</h2>
            <p className="mt-3 text-sm text-white/70">{summary.savingsRate == null ? 'Savings rate requires recorded income.' : `${Math.round(summary.savingsRate)}% recorded savings rate this month`}</p>
            <ul className="mt-4 space-y-3">
              {goals.slice(0, 3).map(goal => <li key={goal.id} className="flex flex-wrap justify-between gap-2 border-t border-white/10 pt-3 text-sm">
                <span>{goal.title}</span><span className="text-emerald-100">{money(goal.currentAmount)} of {money(goal.targetAmount)}</span>
              </li>)}
            </ul>
            <button className="workspace-secondary mt-5" onClick={() => setActiveTab('goals')}>View savings goals <ArrowUpRight size={16} /></button>
          </section>
        )}
      </div>
    </div>
  );
}
