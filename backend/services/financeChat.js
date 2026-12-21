const { listBudgetRecords } = require('./budgetRecords');

const indiaDate = date => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(date);

const categoryAliases = {
  groceries: 'grocer', grocery: 'grocer', dining: 'Food', restaurants: 'Food',
  rent: 'Rent', travel: 'Transport', salary: 'Salary',
};

function rangeFor(period, today) {
  const [year, month, day] = today.split('-').map(Number);
  const date = (monthOffset, dateOfMonth = 1) => new Date(Date.UTC(year, month - 1 + monthOffset, dateOfMonth));
  const iso = value => value.toISOString().slice(0, 10);
  const end = date(0, day + 1);
  if (period === 'last_month') return [iso(date(-1)), iso(date(0)), iso(date(-2)), iso(date(-1))];
  if (period === 'last_3_months') return [iso(date(-2)), iso(end), iso(date(-5)), iso(date(-2))];
  if (period === 'this_year') return [iso(date(1 - month)), iso(end), iso(date(1 - month - 12)), iso(date(1 - month))];
  if (period === 'last_30_days') return [iso(date(0, day - 29)), iso(end), iso(date(0, day - 59)), iso(date(0, day - 29))];
  return [iso(date(0)), iso(end), iso(date(-1)), iso(date(0))];
}

const money = (paise, hidden) => {
  if (hidden) return '₹ ••••••';
  const value = BigInt(paise ?? 0);
  const absolute = value < 0n ? -value : value;
  const suffix = absolute % 100n;
  return (value < 0n ? '−' : '') + '₹' + (absolute / 100n).toLocaleString('en-IN') +
    (suffix ? '.' + suffix.toString().padStart(2, '0') : '');
};

function scenarioAmount(plan, question, previous) {
  const convert = text => {
    const digits = text.replace(/[₹,\s]/g, '');
    if (!/^\d{1,12}(\.\d{1,2})?$/.test(digits)) return null;
    const [whole, split = ''] = digits.split('.');
    return BigInt(whole) * 100n + BigInt(split.padEnd(2, '0'));
  };
  const requested = convert(plan.amount);
  if (!requested) return null;
  const numbers = question.match(/\d[\d,]*(?:\.\d{1,2})?/g) ?? [];
  return numbers.some(number => convert(number) === requested) ||
    (!numbers.length && previous?.action === plan.action && convert(previous.amount) === requested)
    ? requested : null;
}

async function answerQuestion(pool, userId, plan, { question, previous, hidden, today = indiaDate(new Date()) }) {
  const rupees = amount => money(amount, hidden);
  const [start, end, earlierStart, earlierEnd] = rangeFor(plan.period, today);
  const lastDay = new Date(Date.parse(end) - 86400000).toISOString().slice(0, 10);
  const period = `${start} through ${lastDay}`;
  if (plan.action === 'help') {
    return 'I can help with your spending, merchants, income, cash flow, unpaid bills, balances, budgets and savings goals. Try asking about a category or date range.';
  }
  if (plan.action === 'balance' || plan.action === 'purchase') {
    const { rows: [row] } = await pool.query(
      `SELECT COUNT(*) AS count, COALESCE(SUM(GREATEST(balance_paise, 0)), 0) AS liquid
       FROM public.accounts WHERE user_id = $1 AND account_type IN ('checking', 'savings', 'wallet')`,
      [userId]
    );
    if (!Number(row.count)) return 'Add a checking, savings or wallet account to see available cash.';
    const { rows: [bills] } = await pool.query(
      `SELECT COALESCE(SUM(amount_paise), 0) AS total FROM public.bills
       WHERE user_id = $1 AND status != 'paid' AND due_date < ($2::date + 1)`,
      [userId, today]
    );
    if (plan.action === 'balance') return `Your recorded liquid cash is ${rupees(row.liquid)}.`;
    const cost = scenarioAmount(plan, question, previous);
    if (!cost) return 'What purchase amount should I use in rupees?';
    const remaining = BigInt(row.liquid) - BigInt(bills.total) - cost;
    return `A ${rupees(cost)} purchase would leave ${rupees(remaining)} after recorded unpaid bills through today. Future income and unrecorded expenses are excluded.`;
  }
  if (plan.action === 'bills') {
    const { rows } = await pool.query(
      `SELECT name, amount_paise, due_date::text AS due FROM public.bills
       WHERE user_id = $1 AND status != 'paid' ORDER BY due_date LIMIT 6`, [userId]);
    if (!rows.length) return 'You have no recorded unpaid bills.';
    return 'Next recorded unpaid bills:\n' + rows.map(row => `${row.name} · ${rupees(row.amount_paise)} · due ${row.due}`).join('\n');
  }
  if (plan.action === 'budgets') {
    if (!['this_month', 'last_month'].includes(plan.period)) {
      return 'Budget limits are monthly. Ask for this month or last month.';
    }
    const budgets = await listBudgetRecords(pool, userId, start, end);
    const matches = budgets.filter(budget => budget.category.toLowerCase().includes(plan.filter.toLowerCase()));
    if (matches.length) {
      return matches.slice(0, 6).map(budget => {
        const remaining = BigInt(budget.limit_paise) - BigInt(budget.spent_paise);
        const description = remaining < 0n ? `${rupees(-remaining)} over the limit` : `${rupees(remaining)} left to spend`;
        return `${budget.category}: ${rupees(budget.spent_paise)} spent against a ${rupees(budget.limit_paise)} monthly limit, with ${description} (${period}).`;
      }).join('\n') + ' Budget limits track spending. Savings goals track money set aside.';
    }
    if (!plan.filter) return 'You have no recorded budgets. Open Budgets to add a spending limit.';
  }
  if (plan.action === 'goals' || plan.action === 'budgets') {
    const { rows } = await pool.query(
      `SELECT name, target_paise, saved_paise FROM public.savings_goals WHERE user_id = $1
       AND ($2::text = '' OR strpos(lower(name), lower($2)) > 0)
       ORDER BY target_date NULLS LAST, id LIMIT 6`, [userId, plan.filter]);
    if (!rows.length) return plan.action === 'budgets'
      ? `I couldn’t find a budget or savings goal matching “${plan.filter}”. Check the name in Budgets or Savings Goals.`
      : 'No recorded savings goal matches. Try asking for all savings goals or use the goal’s name.';
    const monthly = scenarioAmount(plan, question, previous);
    return rows.map(goal => {
      const left = BigInt(goal.target_paise) - BigInt(goal.saved_paise);
      const remaining = left > 0n ? ` ${rupees(left)} still to save.` : ' Target reached.';
      return `${goal.name}: ${rupees(goal.saved_paise)} saved of ${rupees(goal.target_paise)}.` + remaining +
        (monthly && left > 0n ? ` At ${rupees(monthly)} a month, about ${(left + monthly - 1n) / monthly} months.` : '');
    }).join('\n');
  }
  const subject = categoryAliases[plan.filter.toLowerCase()] ?? plan.filter;
  const { rows } = await pool.query(
    `SELECT CASE WHEN transaction_date >= $2 THEN 'current' ELSE 'earlier' END AS period,
       type, category, COUNT(*) AS count, SUM(amount_paise) AS total
     FROM public.transactions
     WHERE user_id = $1 AND (
       (transaction_date >= $2::date AND transaction_date < $3::date) OR
       ($4::boolean AND transaction_date >= $5::date AND transaction_date < $6::date)
     ) AND type IN ('income', 'expense')
       AND NOT (category IS NOT DISTINCT FROM 'Savings' AND COALESCE(description, '') LIKE 'Contribution to %')
       AND ($7::text = '' OR CASE WHEN $8::boolean
         THEN strpos(lower(COALESCE(merchant, '')), lower($7)) > 0
         ELSE strpos(lower(COALESCE(category, '')), lower($7)) > 0
           OR strpos(lower(COALESCE(merchant, '')), lower($7)) > 0
       END)
     GROUP BY 1, type, category`,
    [userId, start, end, plan.action === 'compare', earlierStart, earlierEnd, subject, plan.action === 'merchant']
  );
  const current = rows.filter(row => row.period === 'current');
  const sum = (items, type) => items.filter(row => row.type === type).reduce((total, row) => total + BigInt(row.total), 0n);
  const spending = sum(current, 'expense');
  const income = sum(current, 'income');
  const scope = plan.filter ? ` matching “${plan.filter}”` : '';
  if (plan.action === 'compare') {
    const earlier = rows.filter(row => row.period === 'earlier');
    const comparisonEnd = new Date(Date.parse(earlierEnd) - 86400000).toISOString().slice(0, 10);
    const format = group => group.length ? rupees(sum(group, 'expense')) : 'no recorded activity';
    return `Spending${scope}: ${format(current)} (${period}) versus ${format(earlier)} (${earlierStart} through ${comparisonEnd}).`;
  }
  if (!current.length) return `I found no recorded activity${scope} for ${period}.`;
  if (plan.action === 'income') return `Recorded income${scope} was ${rupees(income)} for ${period}.`;
  if (plan.action === 'cash_flow') return `Recorded cash flow was ${rupees(income - spending)} for ${period} (income ${rupees(income)}, spending ${rupees(spending)}).`;
  const top = current.filter(row => row.type === 'expense')
    .sort((a, b) => BigInt(a.total) === BigInt(b.total) ? 0 : BigInt(a.total) > BigInt(b.total) ? -1 : 1).slice(0, 3);
  const breakdown = plan.action === 'spending' && top.length
    ? '\n' + top.map(row => `${row.category || 'Uncategorised'} · ${rupees(row.total)}`).join('\n') : '';
  return `Recorded spending${scope} was ${rupees(spending)} for ${period}.${breakdown}`;
}

module.exports = { answerQuestion };
