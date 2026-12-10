const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

// GET /api/insights/summary - Real-time aggregated financial analytics
router.get('/summary', async (req, res) => {
  try {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
    const startOfMonth = `${currentYear}-${currentMonth}-01`;

    // 1. Total Balance across all accounts
    const balanceResult = await pool.query(
      'SELECT COALESCE(SUM(balance_paise), 0) AS total_balance_paise, COUNT(*) AS total_accounts FROM public.accounts WHERE user_id = $1',
      [req.userId]
    );
    const totalBalancePaise = BigInt(balanceResult.rows[0].total_balance_paise);
    const totalAccounts = parseInt(balanceResult.rows[0].total_accounts, 10);

    // 2. Current Month Income & Expenses
    const currentMonthTxs = await pool.query(
      `SELECT
        type,
        COALESCE(SUM(amount_paise), 0) AS total_paise
       FROM public.transactions
       WHERE user_id = $1
         AND transaction_date >= $2
         AND type IN ('income', 'expense')
       GROUP BY type`,
      [req.userId, startOfMonth]
    );

    let monthlyIncomePaise = 0n;
    let monthlyExpensesPaise = 0n;

    for (const row of currentMonthTxs.rows) {
      if (row.type === 'income') monthlyIncomePaise = BigInt(row.total_paise);
      if (row.type === 'expense') monthlyExpensesPaise = BigInt(row.total_paise);
    }

    const netSavingsPaise = monthlyIncomePaise - monthlyExpensesPaise;
    const savingsRate = monthlyIncomePaise > 0n
      ? Math.max(0, Math.min(100, Math.round(Number(netSavingsPaise * 100n / monthlyIncomePaise))))
      : 0;

    // 3. Category Breakdown for current month
    const categorySpending = await pool.query(
      `SELECT
        category,
        COALESCE(SUM(amount_paise), 0) AS total_paise,
        COUNT(*) AS transaction_count
       FROM public.transactions
       WHERE user_id = $1
         AND transaction_date >= $2
         AND type = 'expense'
       GROUP BY category
       ORDER BY total_paise DESC`,
      [req.userId, startOfMonth]
    );

    // 4. Monthly Trend (Past 6 months)
    const trendResult = await pool.query(
      `SELECT
        TO_CHAR(transaction_date, 'YYYY-MM') AS month,
        type,
        COALESCE(SUM(amount_paise), 0) AS total_paise
       FROM public.transactions
       WHERE user_id = $1
         AND transaction_date >= (CURRENT_DATE - INTERVAL '6 months')
         AND type IN ('income', 'expense')
       GROUP BY TO_CHAR(transaction_date, 'YYYY-MM'), type
       ORDER BY month ASC`,
      [req.userId]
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
       LEFT JOIN public.accounts a ON t.account_id = a.id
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
       ORDER BY due_date ASC
       LIMIT 5`,
      [req.userId]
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
        monthly_income_paise: monthlyIncomePaise.toString(),
        monthly_expenses_paise: monthlyExpensesPaise.toString(),
        net_savings_paise: netSavingsPaise.toString(),
        savings_rate: savingsRate,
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

module.exports = router;
