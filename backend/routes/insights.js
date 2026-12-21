const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const dateInIndia = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
const { predict } = require('../services/predict');
const { planQuestion, validatePlan } = require('../services/chatPlanner');
const { answerQuestion } = require('../services/financeChat');
let chatBusy = false;

router.use(authenticateToken);

router.post('/chat', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question || question.length > 400) return res.status(400).json({ message: 'Enter a question of 1–400 characters.' });
  if (chatBusy) return res.status(429).json({ message: 'The local model is answering another question. Try again shortly.' });
  const previous = validatePlan(req.body.previous);
  const lastQuestion = typeof req.body.lastQuestion === 'string' ? req.body.lastQuestion.slice(0, 400) : '';
  const controller = new AbortController();
  const close = () => controller.abort();
  res.once('close', close);
  chatBusy = true;
  try {
    const plan = await planQuestion(question, previous, lastQuestion, AbortSignal.any([
      controller.signal, AbortSignal.timeout(40000),
    ]));
    if (!controller.signal.aborted) {
      const answer = await answerQuestion(pool, req.userId, plan, { question, previous, hidden: req.body.hidden === true });
      res.json({ answer, plan: plan.action === 'help' ? previous : plan });
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      console.error('Private chat unavailable:', error.name);
      res.status(503).json({ message: 'The local AI could not answer right now. Check that the model is running and retry.' });
    }
  } finally {
    chatBusy = false;
    res.removeListener('close', close);
  }
});

// GET /api/insights/summary - Real-time aggregated financial analytics
router.get('/summary', async (req, res) => {
  try {
    const now = new Date();
    const today = dateInIndia(now);
    const monthStart = today.slice(0, 7) + '-01';

    // 1. Total Balance across all accounts
    const balanceResult = await pool.query(
      `SELECT COALESCE(SUM(balance_paise) FILTER (
          WHERE account_type IN ('checking', 'savings', 'wallet') AND balance_paise >= 0), 0) AS liquid_paise,
        COALESCE(SUM(balance_paise) FILTER (WHERE account_type = 'investment'), 0) AS investment_paise,
        COALESCE(SUM(ABS(balance_paise)) FILTER (WHERE account_type = 'credit'
          OR (account_type IN ('checking', 'savings', 'wallet') AND balance_paise < 0)), 0) AS liability_paise,
        COUNT(*) AS total_accounts
       FROM public.accounts WHERE user_id = $1`,
      [req.userId]
    );
    const { liquid_paise, investment_paise, liability_paise } = balanceResult.rows[0];
    const totalBalancePaise = BigInt(liquid_paise) + BigInt(investment_paise) - BigInt(liability_paise);
    const totalAccounts = parseInt(balanceResult.rows[0].total_accounts, 10);

    // 2. Current Month Income & Expenses
    const currentMonthTxs = await pool.query(
      `SELECT
        type,
        COALESCE(SUM(amount_paise), 0) AS total_paise
       FROM public.transactions
       WHERE user_id = $1
         AND transaction_date >= $2 AND transaction_date < ($3::date + 1)
         AND type IN ('income', 'expense')
         AND NOT (category IS NOT DISTINCT FROM 'Savings' AND COALESCE(description, '') LIKE 'Contribution to %')
       GROUP BY type`,
      [req.userId, monthStart, today]
    );

    let monthlyIncomePaise = 0n;
    let monthlyExpensesPaise = 0n;

    for (const row of currentMonthTxs.rows) {
      if (row.type === 'income') monthlyIncomePaise = BigInt(row.total_paise);
      if (row.type === 'expense') monthlyExpensesPaise = BigInt(row.total_paise);
    }

    const netSavingsPaise = monthlyIncomePaise - monthlyExpensesPaise;
    const savingsRate = monthlyIncomePaise > 0n
      ? Number(netSavingsPaise) / Number(monthlyIncomePaise) * 100
      : null;

    // 3. Category Breakdown for current month
    const categorySpending = await pool.query(
      `SELECT
        category,
        COALESCE(SUM(amount_paise), 0) AS total_paise,
        COUNT(*) AS transaction_count
       FROM public.transactions
       WHERE user_id = $1
         AND transaction_date >= $2 AND transaction_date < ($3::date + 1)
         AND type = 'expense'
         AND NOT (category IS NOT DISTINCT FROM 'Savings' AND COALESCE(description, '') LIKE 'Contribution to %')
       GROUP BY category
       ORDER BY total_paise DESC`,
      [req.userId, monthStart, today]
    );

    // 4. Monthly Trend (Past 6 months)
    const trendResult = await pool.query(
      `SELECT
        TO_CHAR(transaction_date, 'YYYY-MM') AS month,
        type,
        COALESCE(SUM(amount_paise), 0) AS total_paise
       FROM public.transactions
       WHERE user_id = $1
         AND transaction_date >= ($2::date - INTERVAL '5 months')
         AND transaction_date < ($3::date + 1)
         AND type IN ('income', 'expense')
         AND NOT (category IS NOT DISTINCT FROM 'Savings' AND COALESCE(description, '') LIKE 'Contribution to %')
       GROUP BY TO_CHAR(transaction_date, 'YYYY-MM'), type
       ORDER BY month ASC`,
      [req.userId, monthStart, today]
    );

    // Format monthly trends
    const trendsMap = {};
    for (const row of trendResult.rows) {
      if (!trendsMap[row.month]) {
        trendsMap[row.month] = { month: row.month, income_paise: 0, expense_paise: 0 };
      }
      if (row.type === 'income') trendsMap[row.month].income_paise = Number(row.total_paise);
      if (row.type === 'expense') trendsMap[row.month].expense_paise = Number(row.total_paise);
    }
    const monthlyTrends = Object.values(trendsMap);

    // 5. Recent 5 Transactions
    const recentTxs = await pool.query(
      `SELECT
        t.id,
        t.transaction_date,
        t.description,
        t.merchant,
        t.type,
        t.category,
        t.amount_paise,
        t.status,
        a.name AS account_name
       FROM public.transactions t
       LEFT JOIN public.accounts a ON t.account_id = a.id AND t.user_id = a.user_id
       WHERE t.user_id = $1
       ORDER BY t.transaction_date DESC, t.created_at DESC
       LIMIT 5`,
      [req.userId]
    );

    // 6. Upcoming Bills (next 30 days)
    const upcomingBills = await pool.query(
      `SELECT
        id,
        name,
        amount_paise,
        due_date,
        status,
        category
       FROM public.bills
       WHERE user_id = $1
         AND status != 'paid'
         AND due_date BETWEEN $2::date AND $2::date + 30
       ORDER BY due_date ASC
       LIMIT 5`,
      [req.userId, today]
    );

    // 7. Goals summary
    const goalsSummary = await pool.query(
      `SELECT
        COUNT(*) AS total_goals,
        COALESCE(SUM(target_paise), 0) AS total_target_paise,
        COALESCE(SUM(saved_paise), 0) AS total_saved_paise
       FROM public.savings_goals
       WHERE user_id = $1`,
      [req.userId]
    );

    res.json({
      success: true,
      summary: {
        total_balance_paise: totalBalancePaise.toString(),
        total_accounts: totalAccounts,
        liquid_paise: String(liquid_paise),
        investment_paise: String(investment_paise),
        liability_paise: String(liability_paise),
        monthly_income_paise: monthlyIncomePaise.toString(),
        monthly_expenses_paise: monthlyExpensesPaise.toString(),
        net_savings_paise: netSavingsPaise.toString(),
        savings_rate: savingsRate,
        has_current_month_history: currentMonthTxs.rows.length > 0,
        category_spending: categorySpending.rows,
        monthly_trends: monthlyTrends,
        recent_transactions: recentTxs.rows,
        upcoming_bills: upcomingBills.rows,
        goals: {
          total_goals: parseInt(goalsSummary.rows[0].total_goals, 10),
          total_target_paise: goalsSummary.rows[0].total_target_paise,
          total_saved_paise: goalsSummary.rows[0].total_saved_paise
        }
      }
    });
  } catch (error) {
    console.error('Failed to generate insights summary:', error.message);
    res.status(500).json({ success: false, message: 'Unable to calculate financial summary.' });
  }
});

router.post('/balance-history', async (req, res) => {
  const today = dateInIndia(new Date());
  try {
    await pool.query(
      `INSERT INTO public.balance_snapshots (user_id, observation_date, balance_paise)
       SELECT $1, $2, SUM(CASE WHEN account_type = 'credit' THEN -ABS(balance_paise) ELSE balance_paise END)
       FROM public.accounts WHERE user_id = $1 HAVING COUNT(*) > 0
       ON CONFLICT (user_id, observation_date) DO UPDATE
       SET balance_paise = EXCLUDED.balance_paise, observed_at = EXCLUDED.observed_at
       WHERE public.balance_snapshots.observed_at <= EXCLUDED.observed_at`,
      [req.userId, today]
    );
    const { rows } = await pool.query(
      `SELECT observation_date::text AS date, balance_paise
       FROM public.balance_snapshots
       WHERE user_id = $1 AND observation_date BETWEEN $2::date - 364 AND $2::date
       ORDER BY observation_date`,
      [req.userId, today]
    );
    res.json({ observations: rows });
  } catch (error) {
    console.error('Balance history unavailable:', error.code);
    res.status(503).json({ message: 'Balance history is unavailable.' });
  }
});

router.get('/predictions', async (req, res) => {
  try {
    const predictions = await predict(pool, req.userId, dateInIndia(new Date()));
    res.json(predictions);
  } catch (error) {
    console.error('Prediction request failed:', error.name);
    res.status(503).json({ message: 'Predictive insights are temporarily unavailable.' });
  }
});

module.exports = router;
