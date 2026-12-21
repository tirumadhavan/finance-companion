const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const { listBudgetRecords } = require('../services/budgetRecords');

const router = express.Router();

router.use(authenticateToken);

// GET /api/budgets - List budgets with computed spent for current month
router.get('/', async (req, res) => {
  try {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const start = today.slice(0, 7) + '-01';
    const end = new Date(Date.parse(today) + 86400000).toISOString().slice(0, 10);
    const budgets = await listBudgetRecords(pool, req.userId, start, end);
    res.json({ success: true, count: budgets.length, budgets });
  } catch (error) {
    console.error('Failed to fetch budgets:', error.message);
    res.status(500).json({ success: false, message: 'Unable to fetch budgets.' });
  }
});

// POST /api/budgets - Create a new budget
router.post('/', async (req, res) => {
  const { category, limit_paise, period = 'monthly', start_date, alert_threshold = 0.8, notes } = req.body;

  const limit = Math.round(Number(limit_paise));
  if (!category || !limit || limit <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Category and positive limit_paise are required.'
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO public.budgets (
        user_id,
        category,
        limit_paise,
        period,
        start_date,
        alert_threshold,
        notes
       ) VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.userId,
        category.trim(),
        limit,
        period || 'monthly',
        start_date || new Date().toISOString().split('T')[0],
        Number(alert_threshold) || 0.8,
        notes ? notes.trim() : null
      ]
    );

    res.status(201).json({
      success: true,
      budget: result.rows[0]
    });
  } catch (error) {
    console.error('Failed to create budget:', error.message);
    res.status(500).json({ success: false, message: 'Unable to create budget.' });
  }
});

// PUT /api/budgets/:id - Update budget
router.put('/:id', async (req, res) => {
  const budgetId = req.params.id;
  const { category, limit_paise, period, alert_threshold, notes } = req.body;

  try {
    const result = await pool.query(
      `UPDATE public.budgets
       SET
        category = COALESCE($1, category),
        limit_paise = COALESCE($2, limit_paise),
        period = COALESCE($3, period),
        alert_threshold = COALESCE($4, alert_threshold),
        notes = COALESCE($5, notes)
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
      [
        category ? category.trim() : null,
        limit_paise !== undefined ? Math.round(Number(limit_paise)) : null,
        period || null,
        alert_threshold !== undefined ? Number(alert_threshold) : null,
        notes !== undefined ? notes : null,
        budgetId,
        req.userId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Budget not found.' });
    }

    res.json({
      success: true,
      budget: result.rows[0]
    });
  } catch (error) {
    console.error('Failed to update budget:', error.message);
    res.status(500).json({ success: false, message: 'Unable to update budget.' });
  }
});

// DELETE /api/budgets/:id - Delete budget
router.delete('/:id', async (req, res) => {
  const budgetId = req.params.id;

  try {
    const result = await pool.query(
      'DELETE FROM public.budgets WHERE id = $1 AND user_id = $2 RETURNING id',
      [budgetId, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Budget not found.' });
    }

    res.json({ success: true, message: 'Budget deleted successfully.' });
  } catch (error) {
    console.error('Failed to delete budget:', error.message);
    res.status(500).json({ success: false, message: 'Unable to delete budget.' });
  }
});

module.exports = router;
