const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

// GET /api/transactions/export - CSV export of authenticated user's transactions
router.get('/export', async (req, res) => {
  try {
    const result = await pool.query(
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
       ORDER BY t.transaction_date DESC, t.created_at DESC`,
      [req.userId]
    );

    let csv = 'ID,Date,Description,Merchant,Type,Category,Amount (INR),Account,Status\r\n';
    for (const r of result.rows) {
      const amountRupees = (Number(r.amount_paise) / 100).toFixed(2);
      const escape = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
      csv += `${r.id},${r.transaction_date},${escape(r.description)},${escape(r.merchant)},${r.type},${escape(r.category)},${amountRupees},${escape(r.account_name)},${r.status || 'cleared'}\r\n`;
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    res.send(csv);
  } catch (error) {
    console.error('CSV export failed:', error.message);
    res.status(500).json({ success: false, message: 'Failed to export transactions.' });
  }
});

// GET /api/transactions - List transactions with filtering & pagination
router.get('/', async (req, res) => {
  const { search, category, type, account_id, limit = 50, offset = 0 } = req.query;

  try {
    let whereClauses = ['t.user_id = $1'];
    let params = [req.userId];
    let paramIndex = 2;

    if (search) {
      whereClauses.push(`(t.description ILIKE $${paramIndex} OR t.merchant ILIKE $${paramIndex} OR t.category ILIKE $${paramIndex})`);
      params.push(`%${search.trim()}%`);
      paramIndex++;
    }

    if (category && category !== 'all') {
      whereClauses.push(`t.category = $${paramIndex}`);
      params.push(category);
      paramIndex++;
    }

    if (type && type !== 'all') {
      whereClauses.push(`t.type = $${paramIndex}`);
      params.push(type);
      paramIndex++;
    }

    if (account_id) {
      whereClauses.push(`t.account_id = $${paramIndex}`);
      params.push(account_id);
      paramIndex++;
    }

    const whereSql = whereClauses.join(' AND ');

    // Count total matching
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM public.transactions t WHERE ${whereSql}`,
      params
    );
    const totalCount = parseInt(countResult.rows[0].count, 10);

    // Fetch page
    params.push(Math.min(100, Math.max(1, parseInt(limit, 10))));
    params.push(Math.max(0, parseInt(offset, 10)));

    const result = await pool.query(
      `SELECT
        t.id,
        t.user_id,
        t.account_id,
        t.to_account_id,
        t.type,
        t.amount_paise,
        t.category,
        t.description,
        t.merchant,
        t.notes,
        t.transaction_date,
        t.status,
        t.created_at,
        a.name AS account_name
       FROM public.transactions t
       LEFT JOIN public.accounts a ON t.account_id = a.id AND t.user_id = a.user_id
       WHERE ${whereSql}
       ORDER BY t.transaction_date DESC, t.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.json({
      success: true,
      total: totalCount,
      count: result.rows.length,
      transactions: result.rows
    });
  } catch (error) {
    console.error('Failed to list transactions:', error.message);
    res.status(500).json({ success: false, message: 'Unable to fetch transactions.' });
  }
});

// POST /api/transactions - Create transaction with atomic balance update
router.post('/', async (req, res) => {
  const {
    account_id,
    type,
    amount_paise,
    category,
    description,
    merchant,
    notes,
    transaction_date,
    status = 'cleared'
  } = req.body;

  const amount = Number(amount_paise);
  if (!account_id || !['income', 'expense'].includes(type) || !Number.isSafeInteger(amount) || amount <= 0 || !category) {
    return res.status(400).json({
      success: false,
      message: 'Valid account_id, type (income|expense), positive amount_paise, and category are required.'
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Verify and lock the account belonging to this user
    const accCheck = await client.query(
      'SELECT id, balance_paise FROM public.accounts WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [account_id, req.userId]
    );

    if (accCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    // 2. Adjust account balance atomically
    const balanceDelta = type === 'income' ? amount : -amount;
    await client.query(
      'UPDATE public.accounts SET balance_paise = balance_paise + $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
      [balanceDelta, account_id, req.userId]
    );

    // 3. Record the transaction
    const txDate = transaction_date || new Date().toISOString().split('T')[0];
    const result = await client.query(
      `INSERT INTO public.transactions (
        user_id,
        account_id,
        type,
        amount_paise,
        category,
        description,
        merchant,
        notes,
        transaction_date,
        status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        req.userId,
        account_id,
        type,
        amount,
        category,
        description ? description.trim() : null,
        merchant ? merchant.trim() : null,
        notes ? notes.trim() : null,
        txDate,
        status
      ]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      transaction: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Failed to create transaction:', error.message);
    res.status(500).json({ success: false, message: 'Unable to record transaction.' });
  } finally {
    client.release();
  }
});

// PUT /api/transactions/:id - Edit transaction with atomic balance reconciliation
router.put('/:id', async (req, res) => {
  const txId = req.params.id;
  const {
    account_id,
    type,
    amount_paise,
    category,
    description,
    merchant,
    notes,
    transaction_date,
    status
  } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Fetch and lock existing transaction
    const existingTx = await client.query(
      'SELECT * FROM public.transactions WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [txId, req.userId]
    );

    if (existingTx.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }

    const oldTx = existingTx.rows[0];
    if (oldTx.category === 'Savings' && oldTx.description?.startsWith('Contribution to ')) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'A goal allocation cannot be edited as a standalone transaction.' });
    }
    const newAccountId = account_id || oldTx.account_id;
    const newType = type || oldTx.type;
    const newAmount = amount_paise !== undefined ? Number(amount_paise) : Number(oldTx.amount_paise);

    if (oldTx.type === 'transfer' || !['income', 'expense'].includes(newType) || !Number.isSafeInteger(newAmount) || newAmount <= 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Use the transfer flow for transfers. Other transactions require a positive integer paise amount.' });
    }

    // Verify ownership of target account if different from existing
    if (account_id && account_id !== oldTx.account_id) {
      const targetAccCheck = await client.query(
        'SELECT id FROM public.accounts WHERE id = $1 AND user_id = $2',
        [newAccountId, req.userId]
      );
      if (targetAccCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, message: 'Destination account not found or not owned by you.' });
      }
    }

    // 2. Reconcile balance effects
    // Revert old effect on old account
    const oldDelta = oldTx.type === 'income' ? -Number(oldTx.amount_paise) : Number(oldTx.amount_paise);
    await client.query(
      'UPDATE public.accounts SET balance_paise = balance_paise + $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
      [oldDelta, oldTx.account_id, req.userId]
    );

    // Apply new effect on target account
    const newDelta = newType === 'income' ? newAmount : -newAmount;
    await client.query(
      'UPDATE public.accounts SET balance_paise = balance_paise + $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
      [newDelta, newAccountId, req.userId]
    );

    // 3. Update transaction record
    const result = await client.query(
      `UPDATE public.transactions
       SET
        account_id = $1,
        type = $2,
        amount_paise = $3,
        category = COALESCE($4, category),
        description = COALESCE($5, description),
        merchant = COALESCE($6, merchant),
        notes = COALESCE($7, notes),
        transaction_date = COALESCE($8, transaction_date),
        status = COALESCE($9, status)
       WHERE id = $10 AND user_id = $11
       RETURNING *`,
      [
        newAccountId,
        newType,
        newAmount,
        category,
        description !== undefined ? description : null,
        merchant !== undefined ? merchant : null,
        notes !== undefined ? notes : null,
        transaction_date || null,
        status || null,
        txId,
        req.userId
      ]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      transaction: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Failed to update transaction:', error.message);
    res.status(500).json({ success: false, message: 'Unable to update transaction.' });
  } finally {
    client.release();
  }
});

// DELETE /api/transactions/:id - Delete transaction with atomic balance reversal
router.delete('/:id', async (req, res) => {
  const txId = req.params.id;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Fetch and lock existing transaction
    const existingTx = await client.query(
      'SELECT * FROM public.transactions WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [txId, req.userId]
    );

    if (existingTx.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }

    const tx = existingTx.rows[0];
    if (tx.category === 'Savings' && tx.description?.startsWith('Contribution to ')) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'A goal allocation cannot be deleted as a standalone transaction.' });
    }

    // 2. Revert effect on account balance
    const revertDelta = tx.type === 'income' ? -Number(tx.amount_paise) : Number(tx.amount_paise);
    await client.query(
      'UPDATE public.accounts SET balance_paise = balance_paise + $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
      [revertDelta, tx.account_id, req.userId]
    );

    // If it was a transfer and has to_account_id, revert destination too
    if (tx.type === 'transfer' && tx.to_account_id) {
      await client.query(
        'UPDATE public.accounts SET balance_paise = balance_paise - $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
        [Number(tx.amount_paise), tx.to_account_id, req.userId]
      );
    }

    // 3. Delete the transaction
    await client.query(
      'DELETE FROM public.transactions WHERE id = $1 AND user_id = $2',
      [txId, req.userId]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Transaction deleted and account balance updated.'
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Failed to delete transaction:', error.message);
    res.status(500).json({ success: false, message: 'Unable to delete transaction.' });
  } finally {
    client.release();
  }
});

module.exports = router;
