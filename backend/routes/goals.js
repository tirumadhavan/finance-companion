const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

// GET /api/goals - List savings goals
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        name,
        target_paise,
        saved_paise,
        target_date,
        category,
        color,
        icon_name,
        notes,
        created_at,
        (SELECT CASE WHEN COUNT(DISTINCT date_trunc('month', c.contributed_on)) >= 2
                     THEN ROUND(SUM(c.amount_paise) / 3.0)::bigint END
           FROM public.goal_contributions c
           WHERE c.user_id = g.user_id AND c.goal_id = g.id
             AND c.contributed_on >= date_trunc('month', now() AT TIME ZONE 'Asia/Kolkata') - interval '3 months'
             AND c.contributed_on < date_trunc('month', now() AT TIME ZONE 'Asia/Kolkata')) AS monthly_contribution_paise
       FROM public.savings_goals g
       WHERE user_id = $1
       ORDER BY target_date ASC NULLS LAST, created_at ASC`,
      [req.userId]
    );

    res.json({
      success: true,
      count: result.rows.length,
      goals: result.rows
    });
  } catch (error) {
    console.error('Failed to fetch goals:', error.message);
    res.status(500).json({ success: false, message: 'Unable to fetch savings goals.' });
  }
});

// POST /api/goals - Create a new goal
router.post('/', async (req, res) => {
  const { name, target_paise, saved_paise = 0, target_date, category, color, icon_name, notes } = req.body;

  const target = Math.round(Number(target_paise));
  if (!name || !target || target <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Name and positive target_paise are required.'
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO public.savings_goals (
        user_id,
        name,
        target_paise,
        saved_paise,
        target_date,
        category,
        color,
        icon_name,
        notes
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        req.userId,
        name.trim(),
        target,
        Math.max(0, Math.round(Number(saved_paise) || 0)),
        target_date || null,
        category || 'General',
        color || '#10b981',
        icon_name || 'Target',
        notes ? notes.trim() : null
      ]
    );

    res.status(201).json({
      success: true,
      goal: result.rows[0]
    });
  } catch (error) {
    console.error('Failed to create goal:', error.message);
    res.status(500).json({ success: false, message: 'Unable to create savings goal.' });
  }
});

// PUT /api/goals/:id - Update goal
router.put('/:id', async (req, res) => {
  const goalId = req.params.id;
  const { name, target_paise, saved_paise, target_date, category, color, icon_name, notes } = req.body;

  try {
    const result = await pool.query(
      `UPDATE public.savings_goals
       SET
        name = COALESCE($1, name),
        target_paise = COALESCE($2, target_paise),
        saved_paise = COALESCE($3, saved_paise),
        target_date = COALESCE($4, target_date),
        category = COALESCE($5, category),
        color = COALESCE($6, color),
        icon_name = COALESCE($7, icon_name),
        notes = COALESCE($8, notes)
       WHERE id = $9 AND user_id = $10
       RETURNING *`,
      [
        name ? name.trim() : null,
        target_paise !== undefined ? Math.round(Number(target_paise)) : null,
        saved_paise !== undefined ? Math.round(Number(saved_paise)) : null,
        target_date || null,
        category || null,
        color || null,
        icon_name || null,
        notes !== undefined ? notes : null,
        goalId,
        req.userId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Savings goal not found.' });
    }

    res.json({
      success: true,
      goal: result.rows[0]
    });
  } catch (error) {
    console.error('Failed to update goal:', error.message);
    res.status(500).json({ success: false, message: 'Unable to update savings goal.' });
  }
});

// DELETE /api/goals/:id - Delete goal
router.delete('/:id', async (req, res) => {
  const goalId = req.params.id;

  try {
    const result = await pool.query(
      'DELETE FROM public.savings_goals WHERE id = $1 AND user_id = $2 RETURNING id',
      [goalId, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Savings goal not found.' });
    }

    res.json({ success: true, message: 'Savings goal deleted successfully.' });
  } catch (error) {
    console.error('Failed to delete goal:', error.message);
    res.status(500).json({ success: false, message: 'Unable to delete savings goal.' });
  }
});

// POST /api/goals/:id/contribute - Atomic contribution from an account to a savings goal
router.post('/:id/contribute', async (req, res) => {
  const goalId = req.params.id;
  const { account_id, amount_paise, date } = req.body;

  const amount = Number(amount_paise);
  if (!account_id || !Number.isSafeInteger(amount) || amount <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Valid account_id and positive amount_paise are required.'
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Lock savings goal
    const goalResult = await client.query(
      'SELECT id, name, target_paise, saved_paise FROM public.savings_goals WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [goalId, req.userId]
    );

    if (goalResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Savings goal not found.' });
    }

    // 2. Lock funding account
    const accResult = await client.query(
      'SELECT id, name, balance_paise FROM public.accounts WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [account_id, req.userId]
    );

    if (accResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Funding account not found.' });
    }

    if (BigInt(accResult.rows[0].balance_paise) < BigInt(amount)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Insufficient balance in selected account.' });
    }

    // 3. Deduct from account balance
    await client.query(
      'UPDATE public.accounts SET balance_paise = balance_paise - $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
      [amount, account_id, req.userId]
    );

    // 4. Add to goal saved_paise
    const updatedGoal = await client.query(
      'UPDATE public.savings_goals SET saved_paise = saved_paise + $1 WHERE id = $2 AND user_id = $3 RETURNING *',
      [amount, goalId, req.userId]
    );

    // Preserve the ledger entry and link the allocation to its goal.
    const txDate = date || new Date().toISOString().split('T')[0];
    const ledger = await client.query(
      `INSERT INTO public.transactions (
        user_id,
        account_id,
        type,
        amount_paise,
        category,
        description,
        transaction_date,
        status
       ) VALUES ($1, $2, 'expense', $3, 'Savings', $4, $5, 'cleared') RETURNING id`,
      [
        req.userId,
        account_id,
        amount,
        `Contribution to ${goalResult.rows[0].name}`,
        txDate
      ]
    );

    await client.query(
      'INSERT INTO public.goal_contributions (user_id, goal_id, transaction_id, contributed_on, amount_paise) VALUES ($1, $2, $3, $4, $5)',
      [req.userId, goalId, ledger.rows[0].id, txDate, amount]
    );
    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Contribution completed successfully.',
      goal: updatedGoal.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Goal contribution failed:', error.message);
    res.status(500).json({ success: false, message: 'Goal contribution failed.' });
  } finally {
    client.release();
  }
});

module.exports = router;
