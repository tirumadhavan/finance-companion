import React, { useEffect, useState } from 'react';
import { ArrowUp, ChartNoAxesCombined, Sparkles } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { PrivateFinanceChat } from './PrivateFinanceChat';
import { useAuth } from '../../context/AuthContext';
import { useFinance } from '../../context/FinanceContext';
import { financeApi } from '../../services/financeApi';
import { formatCurrency } from '../../utils/formatters';

interface Forecast {
  month_end_paise: number;
  month_end_range_paise: [number, number];
  next_month_paise: number;
  next_month_range_paise: [number, number];
}

interface Predictions {
  forecast: Forecast | null;
  categories: Record<string, Forecast>;
  reason: string | null;
  remaining_expense_paise?: number;
  remaining_income_paise?: number | null;
  recurring_merchants?: { merchant: string; typical_month_paise: number }[];
  category_changes?: { category: string; change_paise: number }[];
  unusual_spending: { date: string; category: string; amount_paise: number; historical_median_paise: number; prior_observations: number }[];
}

export function PredictiveInsights() {
  const { token, isDemoMode, user } = useAuth();
  const { transactions, summary, settings, goals, bills, accounts, isLoadingData, dataError } = useFinance();
  const [result, setResult] = useState<{ token: string; predictions?: Predictions; error?: string }>();
  const [question, setQuestion] = useState('');
  const [plannedSavings, setPlannedSavings] = useState('');
  const [askedQuestion, setAskedQuestion] = useState('');
  const predictions = result?.token === token ? result?.predictions : undefined;
  const money = (paise: number) => formatCurrency(paise / 100, settings.currency, settings.privacyMode);
  useEffect(() => setAskedQuestion(''), [user?.id, isDemoMode]);
  useEffect(() => {
    setResult(undefined);
    if (!token) return;
    const controller = new AbortController();
    financeApi.getInsights<Predictions>('predictions', token, controller.signal)
      .then(value => setResult({ token, predictions: value }))
      .catch(() => {
        if (!controller.signal.aborted) setResult({ token, error: 'Predictive insights are temporarily unavailable.' });
      });
    return () => controller.abort();
  }, [token, transactions]);

  const forecast = predictions?.forecast;
  const top = summary.categoryBreakdown[0];
  const questionText = askedQuestion.toLowerCase();
  const spend = questionText.match(/\b(?:spend|spending|buy|purchase)\b[^\d]{0,30}(\d[\d,]*(?:\.\d{1,2})?)/);
  const proposedPaise = spend ? Math.round(Number(spend[1].replaceAll(',', '')) * 100) : 0;
  const month = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(new Date());
  const outstandingBills = bills.filter(bill => !bill.isPaidThisPeriod && bill.dueDate.slice(0, 7) <= month);
  const billPaise = outstandingBills.reduce((total, bill) => total + Math.round(bill.amount * 100), 0);
  const liquidPaise = Math.round(summary.totalLiquidCash * 100);
  const afterBills = liquidPaise - billPaise;
  const plannedPaise = Math.round(Number(plannedSavings || 0) * 100);
  const projectedCash = forecast && predictions?.remaining_income_paise != null && Number.isSafeInteger(plannedPaise) && plannedPaise >= 0
    ? liquidPaise + predictions.remaining_income_paise - Math.max(billPaise, predictions.remaining_expense_paise ?? 0) - plannedPaise
    : null;
  let answer = 'Ask about where your money goes, a spending scenario, a savings goal, spending changes, or cash flow.';
  if (spend && !Number.isSafeInteger(proposedPaise)) {
    answer = 'Enter a smaller purchase amount in rupees.';
  } else if (spend && !accounts.length) {
    answer = 'Add an account balance before running a purchase scenario.';
  } else if (spend) {
    answer = `After recorded unpaid bills and that purchase, the remaining recorded liquid cash would be ${money(afterBills - proposedPaise)}. This excludes future income and other unrecorded expenses.`;
  } else if (/goal|reach/.test(questionText)) {
    const goal = goals.find(entry => questionText.includes(entry.title.toLowerCase())) ?? (goals.length === 1 ? goals[0] : undefined);
    if (goal) {
      const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
      const contribution = questionText.match(/(?:save|contribute)\s+₹?\s*(\d[\d,]*(?:\.\d{1,2})?)/);
      const monthly = contribution ? Number(contribution[1].replaceAll(',', '')) : goal.monthlyContribution ?? 0;
      if (remaining === 0) answer = `${goal.title} has reached its recorded target.`;
      else if (monthly > 0 && Number.isSafeInteger(Math.round(monthly * 100))) {
        const months = Math.ceil(Math.round(remaining * 100) / Math.round(monthly * 100));
        answer = `At ${money(monthly * 100)} each month, ${goal.title} would take ${months} months, assuming contributions stay steady.`;
        if (!contribution) answer += ' The rate uses allocations recorded over the last three complete months.';
        if (months <= 1200) {
          const now = new Date();
          const monthAfter = new Date(now.getFullYear(), now.getMonth() + months, 1);
          answer += ` Estimated completion in ${monthAfter.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} if the first contribution is next month.`;
        }
      } else {
        answer = `${goal.title} needs ${money(remaining * 100)} more. Add a monthly contribution amount to run a scenario.`;
      }
    } else answer = goals.length ? 'Include the goal name so I can check its recorded progress.' : 'There are no recorded savings goals.';
  } else if (/changed|trend|compare/.test(questionText)) {
    const complete = summary.monthlyCashFlows.filter(row => row.month !== new Date().toLocaleString('en-IN', { month: 'short' }) || row.year !== new Date().getFullYear());
    const [before, after] = complete.slice(-2);
    answer = before && after
      ? `Recorded spending changed from ${money(before.expenses * 100)} in ${before.month} to ${money(after.expenses * 100)} in ${after.month}.`
      : 'Two completed months with recorded activity are needed to compare spending.';
  } else if (/forecast|predict|next month|month.end/.test(questionText)) {
    answer = forecast ? `Estimated spending next month is ${money(forecast.next_month_paise)}, with a historical range of ${forecast.next_month_range_paise.map(money).join(' to ')}.`
      : (predictions?.reason ?? result?.error ?? (isDemoMode ? 'Live spending forecasts are available with a signed-in account and enough history.' : 'A spending forecast is not available yet.'));
  } else if (/unusual|anomal/.test(questionText)) {
    const alert = predictions?.unusual_spending[0];
    answer = alert ? `A ${money(alert.amount_paise)} ${alert.category} transaction was flagged. The historical median for that category was ${money(alert.historical_median_paise)}.`
      : 'There are no unusual-spending observations available right now.';
  } else if (/cash[ -]?flow|adjust|reduce/.test(questionText)) {
    answer = (accounts.length ? `Recorded liquid cash after unpaid bills through month-end is ${money(afterBills)}.` : 'Add your accounts and upcoming bills to see remaining liquid cash.') +
      (top ? ` Review recorded purchases in ${top.category}, your largest spending category this month.` : '');
  } else if (/money going|spending|where|spent/.test(questionText)) {
    answer = top ? `${top.category} was the largest recorded category this month at ${money(top.amount * 100)} out of ${money(summary.monthlyExpenses * 100)}.` : summary.hasMonthlyHistory ? 'No expenses have been recorded this month.' : 'There is no available spending history for this month.';
  }

  const suggestions = ['Where is my money going?', 'What happens if I spend ₹5,000?', 'How has my spending changed?', 'When might I reach my savings goal?'];
  const ask = (value: string) => {
    const trimmed = value.trim();
    if (trimmed) {
      setAskedQuestion(trimmed);
      setQuestion('');
    }
  };

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[1.15fr_1fr]">
      {token && !isDemoMode ? <PrivateFinanceChat key={`${user?.id}:${settings.privacyMode}`} token={token} privacyMode={settings.privacyMode} /> : <section aria-labelledby="companion-title" className="workspace-assistant min-w-0 rounded-3xl border border-emerald-200/20 p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <BrandLogo size={40} className="border border-emerald-300/25" />
          <div>
            <h2 id="companion-title" className="text-xl font-semibold text-white">Ask Finance Companion</h2>
            <p className="mt-1 text-sm text-emerald-100/70">Local assistant · {isDemoMode ? 'Sample account data' : 'Your recorded activity'}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2" aria-label="Suggested questions">
          {suggestions.map(prompt => <button key={prompt} type="button" onClick={() => ask(prompt)}
            className="workspace-prompt">{prompt}</button>)}
        </div>
        {askedQuestion && <div className="workspace-reply mt-5 space-y-2 rounded-2xl border border-white/10 bg-black/25 p-4" aria-live="polite">
          <p className="break-words text-sm font-medium text-emerald-100">{askedQuestion}</p>
          <p className="flex items-start gap-2 text-sm leading-relaxed text-white/90">
            <Sparkles size={15} className="mt-1 shrink-0 text-emerald-300" aria-hidden="true" />
            {isLoadingData ? 'Loading financial records…' : dataError ? 'Your financial records could not be loaded. Retry from the dashboard to continue.' : answer}
          </p>
        </div>}
        <form className="mt-5" onSubmit={event => { event.preventDefault(); ask(question); }}>
          <label className="sr-only" htmlFor="companion-question">Ask Finance Companion</label>
          <div className="workspace-composer">
            <input id="companion-question" value={question} maxLength={240}
              onChange={event => setQuestion(event.target.value)} placeholder="Ask about spending, cash flow, or a goal…" required />
            <button type="submit" disabled={!question.trim()}><span className="sr-only">Send question</span><ArrowUp size={19} aria-hidden="true" /></button>
          </div>
        </form>
      </section>}
      <section aria-label="Financial predictions" className="min-w-0 rounded-3xl frosted-glass p-5 sm:p-7 border border-white/10 space-y-4 text-sm">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-[#F5F5F0]"><ChartNoAxesCombined size={20} className="text-emerald-300" /> Forecasts and scenarios</h2>
      {!token ? <p>{import.meta.env.VITE_PUBLIC_DEMO === 'true' ? 'Personal forecasts and local AI require the locally installed app.' : 'Sign in to calculate insights from your recorded activity.'}</p> :
        <>
          <div aria-live="polite">
            {forecast ? <>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                {[
                  { label: 'Month-end spending', value: forecast.month_end_paise, range: forecast.month_end_range_paise },
                  { label: 'Next-month spending', value: forecast.next_month_paise, range: forecast.next_month_range_paise },
                ].map(metric => <div key={metric.label} className="rounded-xl border border-emerald-100/15 bg-emerald-950/30 p-3">
                  <div className="text-xs text-emerald-100/75">{metric.label}</div>
                  <strong className="block break-words text-xl text-emerald-50">{money(metric.value)}</strong>
                  <span className="text-xs text-emerald-100/70">{metric.range.map(money).join(' to ')}</span>
                </div>)}
              </div>
              <p className="mt-3 text-xs text-emerald-100/65">Estimates use the last three complete months of recorded activity. Ranges reflect the historical low and high.</p>
              {Object.keys(predictions.categories).length > 0 &&
                <details><summary>Category estimates</summary>
                  <ul>{Object.entries(predictions.categories).map(([category, estimate]) =>
                    <li key={category}>{category} · {money(estimate.month_end_paise)} this month · {money(estimate.next_month_paise)} next month</li>)}</ul>
                </details>}
            </> : <p className="rounded-xl border border-white/10 bg-black/20 p-4 text-emerald-50/80">{predictions?.reason ?? (result?.token === token ? result?.error : undefined) ?? 'Loading forecasts…'}</p>}
          </div>
          {!!predictions?.unusual_spending.length && <>
            <h3 className="font-semibold">Unusual recorded spending</h3>
            <ul>{predictions.unusual_spending.map((alert, index) => <li key={index}>
              {alert.date} · {alert.category} · {money(alert.amount_paise)} compared with a median of {money(alert.historical_median_paise)} across {alert.prior_observations} prior purchases
            </li>)}</ul>
          </>}
          {!!predictions?.recurring_merchants?.length && <details>
            <summary>Merchants recorded in each of the last three months</summary>
            <ul>{predictions.recurring_merchants.map(entry => <li key={entry.merchant}>
              {entry.merchant} · {money(entry.typical_month_paise)} typical monthly total
            </li>)}</ul>
          </details>}
          {!!predictions?.category_changes?.length && <details>
            <summary>Largest category changes between the last two complete months</summary>
            <ul>{predictions.category_changes.map(entry => <li key={entry.category}>
              {entry.category} · {entry.change_paise > 0 ? 'Up' : 'Down'} {money(Math.abs(entry.change_paise))}
            </li>)}</ul>
          </details>}
          {projectedCash !== null && <div className="space-y-2">
            <label className="block">Planned savings through month-end (₹)
              <input className="ml-2 max-w-32 rounded-lg bg-black/30 px-3 py-2" type="number" min="0" step="0.01"
                value={plannedSavings} onChange={event => setPlannedSavings(event.target.value)} />
            </label>
            <p>Estimated month-end liquid cash <strong>{money(projectedCash)}</strong>{projectedCash < 0 && ' · Possible shortfall'}</p>
            <p className="text-[#8E9A92]">Uses recorded liquid cash and income expected after today, less planned savings and the larger of expected remaining spending or recorded unpaid bills.</p>
          </div>}
          {summary.totalLiquidCash !== 0 || outstandingBills.length > 0 ? (
            <p>Recorded liquid cash after unpaid bills through month-end <strong>{money(afterBills)}</strong>{afterBills < 0 && ' · Possible shortfall'}</p>
          ) : null}
        </>}
      </section>
    </div>
  );
}
