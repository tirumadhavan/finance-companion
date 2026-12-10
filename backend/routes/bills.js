const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

// GET /api/bills - List bills
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        b.id,
        b.name,
        b.amount_paise,
        b.due_date,
        b.is_recurring,
        b.status,
        b.account_id,
        b.merchant,
        b.category,
        b.cadence,
        b.auto_pay,
        b.paid_date,
        b.created_at,
        a.name AS account_name
       FROM public.bills b
       LEFT JOIN public.accounts a ON b.account_id = a.id
       WHERE b.user_id = $1
       ORDER BY b.due_date ASC, b.created_at ASC`,
      [req.userId]
    );

    res.json({
      success: true,
      count: result.rows.length,
      bills: result.rows
    });
  } catch (error) {
    console.error('Failed to fetch bills:', error.message);
    res.status(500).json({ success: false, message: 'Unable to fetch bills.' });
  }
});

// POST /api/bills - Create bill
router.post('/', async (req, res) => {
  const {
    name,
    amount_paise,
    due_date,
    is_recurring = false,
    status = 'upcoming',
    account_id,
    merchant,
    category = 'Bills & Utilities',
    cadence = 'monthly',
    auto_pay = false
  } = req.body;

  const amount = Math.round(Number(amount_paise));
  if (!name || !amount || amount <= 0 || !due_date) {
    return res.status(400).json({
      success: false,
      message: 'Name, positive amount_paise, and due_date are required.'
    });
  }

  // If account_id provided, verify ownership
  if (account_id) {
    try {
      const accCheck = await pool.query(
        'SELECT id FROM public.accounts WHERE id = $1 AND user_id = $2',
        [account_id, req.userId]
      );
      if (accCheck.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Linked payment account not found or not owned by you.' });
      }
    } catch (e) {
      return res.status(500).json({ success: false, message: 'Unable to verify payment account.' });
    }
  }

  try {
    const result = await pool.query(
      `INSERT INTO public.bills (
        user_id,
        name,
        amount_paise,
        due_date,
        is_recurring,
        status,
        account_id,
        merchant,
        category,
        cadence,
        auto_pay
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        req.userId,
        name.trim(),
        amount,
        due_date,
        Boolean(is_recurring),
        status || 'upcoming',
        account_id || null,
        merchant ? merchant.trim() : null,
        category || 'Bills & Utilities',
        cadence || 'monthly',
        Boolean(auto_pay)
      ]
    );

    res.status(201).json({
      success: true,
      bill: result.rows[0]
    });
  } catch (error) {
    console.error('Failed to create bill:', error.message);
    res.status(500).json({ success: false, message: 'Unable to create bill.' });
  }
});

// PUT /api/bills/:id - Update bill
router.put('/:id', async (req, res) => {
  const billId = req.params.id;
  const {
    name,
    amount_paise,
    due_date,
    is_recurring,
    status,
    account_id,
    merchant,
    category,
    cadence,
    auto_pay
  } = req.body;

  try {
    // If account_id provided, verify ownership
    if (account_id) {
      const accCheck = await pool.query(
        'SELECT id FROM public.accounts WHERE id = $1 AND user_id = $2',
        [account_id, req.userId]
      );
      if (accCheck.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Linked payment account not found or not owned by you.' });
      }
    }

    const result = await pool.query(
      `UPDATE public.bills
       SET
        name = COALESCE($1, name),
        amount_paise = COALESCE($2, amount_paise),
        due_date = COALESCE($3, due_date),
        is_recurring = COALESCE($4, is_recurring),
        status = COALESCE($5, status),
        account_id = COALESCE($6, account_id),
        merchant = COALESCE($7, merchant),
        category = COALESCE($8, category),
        cadence = COALESCE($9, cadence),
        auto_pay = COALESCE($10, auto_pay)
       WHERE id = $11 AND user_id = $12
       RETURNING *`,
      [
        name ? name.trim() : null,
        amount_paise !== undefined ? Math.round(Number(amount_paise)) : null,
        due_date || null,
        is_recurring !== undefined ? Boolean(is_recurring) : null,
        status || null,
        account_id !== undefined ? account_id : null,
        merchant !== undefined ? (merchant ? merchant.trim() : null) : null,
        category || null,
        cadence || null,
        auto_pay !== undefined ? Boolean(auto_pay) : null,
        billId,
        req.userId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Bill not found.' });
    }

    res.json({
      success: true,
      bill: result.rows[0]
    });
  } catch (error) {
    console.error('Failed to update bill:', error.message);
    res.status(500).json({ success: false, message: 'Unable to update bill.' });
  }
});

// DELETE /api/bills/:id - Delete bill
router.delete('/:id', async (req, res) => {
  const billId = req.params.id;

  try {
    const result = await pool.query(
      'DELETE FROM public.bills WHERE id = $1 AND user_id = $2 RETURNING id',
      [billId, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Bill not found.' });
    }

    res.json({ success: true, message: 'Bill deleted successfully.' });
  } catch (error) {
    console.error('Failed to delete bill:', error.message);
    res.status(500).json({ success: false, message: 'Unable to delete bill.' });
  }
});

// POST /api/bills/:id/pay - Settle/Pay a bill atomically with idempotency protection
router.post('/:id/pay', async (req, res) => {
  const billId = req.params.id;
  const { account_id, payment_date } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Lock bill and check state
    const billResult = await client.query(
      'SELECT * FROM public.bills WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [billId, req.userId]
    );

    if (billResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Bill not found.' });
    }

    const bill = billResult.rows[0];

    // Idempotency: Prevent double payment
    if (bill.status === 'paid') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'This bill has already been marked as paid. Multiple deductions prevented.'
      });
    }

    const targetAccountId = account_id || bill.account_id;
    if (!targetAccountId) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Please provide or select an account to pay this bill from.'
      });
    }

    // 2. Lock account
    const accResult = await client.query(
      'SELECT id, name, balance_paise FROM public.accounts WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [targetAccountId, req.userId]
    );

    if (accResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Payment account not found.' });
    }

    const billAmount = Number(bill.amount_paise);

    // 3. Update bill status
    const payDate = payment_date || new Date().toISOString().split('T')[0];
    const updatedBill = await client.query(
      `UPDATE public.bills
       SET status = 'paid', paid_date = $1, account_id = $2
       WHERE id = $3 AND user_id = $4
       RETURNING *`,
      [payDate, targetAccountId, billId, req.userId]
    );

    // 4. Deduct from account balance
    await client.query(
      'UPDATE public.accounts SET balance_paise = balance_paise - $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
      [billAmount, targetAccountId, req.userId]
    );

    // 5. Record expense transaction
    await client.query(
      `INSERT INTO public.transactions (
        user_id,
        account_id,
        type,
        amount_paise,
        category,
        description,
        merchant,
        transaction_date,
        status
       ) VALUES ($1, $2, 'expense', $3, $4, $5, $6, $7, 'cleared')`,
      [
        req.userId,
        targetAccountId,
        billAmount,
        bill.category || 'Bills & Utilities',
        `Payment for ${bill.name}`,
        bill.merchant || bill.name,
        payDate
      ]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Bill paid successfully and transaction recorded.',
      bill: updatedBill.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Failed to pay bill:', error.message);
    res.status(500).json({ success: false, message: 'Failed to settle bill.' });
  } finally {
    client.release();
  }
});

module.exports = router;
