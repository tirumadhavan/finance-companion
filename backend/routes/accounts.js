const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All routes require verified authentication
router.use(authenticateToken);

// GET /api/accounts - List all accounts for the authenticated user
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        name,
        account_type,
        institution,
        balance_paise,
        currency,
        mask,
        color,
        credit_limit_paise,
        created_at,
        updated_at
       FROM public.accounts
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [req.userId]
    );

    res.json({
      success: true,
      count: result.rows.length,
      accounts: result.rows
    });
  } catch (error) {
    console.error('Failed to fetch accounts:', error.message);
    res.status(500).json({ success: false, message: 'Unable to fetch accounts.' });
  }
});

// POST /api/accounts - Create a new account
router.post('/', async (req, res) => {
  const {
    name,
    account_type,
    institution,
    balance_paise = 0,
    currency = 'INR',
    mask,
    color,
    credit_limit_paise = 0
  } = req.body;

  if (!name || !account_type) {
    return res.status(400).json({
      success: false,
      message: 'Name and account_type are required.'
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO public.accounts (
        user_id,
        name,
        account_type,
        institution,
        balance_paise,
        currency,
        mask,
        color,
        credit_limit_paise
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        req.userId,
        name.trim(),
        account_type,
        institution ? institution.trim() : null,
        Math.round(Number(balance_paise)),
        currency || 'INR',
        mask ? mask.trim() : null,
        color || '#10b981',
        Math.round(Number(credit_limit_paise) || 0)
      ]
    );

    res.status(201).json({
      success: true,
      account: result.rows[0]
    });
  } catch (error) {
    console.error('Failed to create account:', error.message);
    res.status(500).json({ success: false, message: 'Unable to create account.' });
  }
});

// PUT /api/accounts/:id - Update an account
router.put('/:id', async (req, res) => {
  const accountId = req.params.id;
  const { name, account_type, institution, mask, color, credit_limit_paise } = req.body;

  try {
    const result = await pool.query(
      `UPDATE public.accounts
       SET
        name = COALESCE($1, name),
        account_type = COALESCE($2, account_type),
        institution = COALESCE($3, institution),
        mask = COALESCE($4, mask),
        color = COALESCE($5, color),
        credit_limit_paise = COALESCE($6, credit_limit_paise),
        updated_at = NOW()
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [
        name ? name.trim() : null,
        account_type || null,
        institution !== undefined ? (institution ? institution.trim() : null) : null,
        mask !== undefined ? mask : null,
        color || null,
        credit_limit_paise !== undefined ? Math.round(Number(credit_limit_paise)) : null,
        accountId,
        req.userId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    res.json({
      success: true,
      account: result.rows[0]
    });
  } catch (error) {
    console.error('Failed to update account:', error.message);
    res.status(500).json({ success: false, message: 'Unable to update account.' });
  }
});

// DELETE /api/accounts/:id - Delete an account
router.delete('/:id', async (req, res) => {
  const accountId = req.params.id;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Verify ownership
    const check = await client.query(
      'SELECT id FROM public.accounts WHERE id = $1 AND user_id = $2',
      [accountId, req.userId]
    );

    if (check.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    // Check if there are transactions
    const txCheck = await client.query(
      'SELECT COUNT(*) FROM public.transactions WHERE account_id = $1',
      [accountId]
    );

    if (parseInt(txCheck.rows[0].count, 10) > 0) {
      // Option: delete transactions or prevent deletion
      // To prevent orphaned state, we delete transactions associated with this account for this user
      await client.query(
        'DELETE FROM public.transactions WHERE account_id = $1 AND user_id = $2',
        [accountId, req.userId]
      );
    }

    await client.query(
      'DELETE FROM public.accounts WHERE id = $1 AND user_id = $2',
      [accountId, req.userId]
    );

    await client.query('COMMIT');
    res.json({ success: true, message: 'Account deleted successfully.' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Failed to delete account:', error.message);
    res.status(500).json({ success: false, message: 'Unable to delete account.' });
  } finally {
    client.release();
  }
});

// POST /api/accounts/transfer - Atomic transfer between two accounts
router.post('/transfer', async (req, res) => {
  const { from_account_id, to_account_id, amount_paise, description, date } = req.body;

  const amount = Math.round(Number(amount_paise));
  if (!from_account_id || !to_account_id || !amount || amount <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Valid from_account_id, to_account_id, and positive amount_paise are required.'
    });
  }

  if (String(from_account_id) === String(to_account_id)) {
    return res.status(400).json({
      success: false,
      message: 'Source and destination accounts must be different.'
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Row lock both accounts owned by the user
    const sourceAcc = await client.query(
      'SELECT id, name, balance_paise FROM public.accounts WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [from_account_id, req.userId]
    );

    const destAcc = await client.query(
      'SELECT id, name, balance_paise FROM public.accounts WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [to_account_id, req.userId]
    );

    if (sourceAcc.rows.length === 0 || destAcc.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'One or both accounts were not found or not owned by you.'
      });
    }

    // Check available balance
    if (BigInt(sourceAcc.rows[0].balance_paise) < BigInt(amount)) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance in source account.'
      });
    }

    // Debit source
    await client.query(
      'UPDATE public.accounts SET balance_paise = balance_paise - $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
      [amount, from_account_id, req.userId]
    );

    // Credit destination
    await client.query(
      'UPDATE public.accounts SET balance_paise = balance_paise + $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
      [amount, to_account_id, req.userId]
    );

    const txDate = date || new Date().toISOString().split('T')[0];
    const desc = description || `Transfer from ${sourceAcc.rows[0].name} to ${destAcc.rows[0].name}`;

    // Record transfer transaction
    const txResult = await client.query(
      `INSERT INTO public.transactions (
        user_id,
        account_id,
        to_account_id,
        type,
        amount_paise,
        category,
        description,
        transaction_date,
        status
       ) VALUES ($1, $2, $3, 'transfer', $4, 'Transfer', $5, $6, 'cleared')
       RETURNING *`,
      [req.userId, from_account_id, to_account_id, amount, desc, txDate]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Transfer completed successfully.',
      transaction: txResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Transfer failed:', error.message);
    res.status(500).json({ success: false, message: 'Transfer failed.' });
  } finally {
    client.release();
  }
});

module.exports = router;
