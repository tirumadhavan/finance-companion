const express = require('express');
const { randomUUID } = require('node:crypto');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { ImportError, importForAccount, mockProvider, parseImportCsv } = require('../services/imports');

const router = express.Router();
router.use(authenticateToken);

async function transact(action) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await action(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

function endpoint(action) {
  return async (req, res, next) => {
    try {
      res.json(await action(req));
    } catch (error) {
      if (error instanceof ImportError) return res.status(error.status).json({ message: error.message });
      next(error);
    }
  };
}

const isAccountId = id => typeof id === 'string' && /^[1-9]\d{0,17}$/.test(id);

router.post('/csv', endpoint(async req => {
  const { account_id: account, csv } = req.body;
  if (!isAccountId(account)) throw new ImportError('An account ID is required.');
  const rows = parseImportCsv(csv);
  return transact(client => importForAccount(client, req.userId, account, 'csv', rows));
}));

router.use('/mock', (req, res, next) => process.env.ENABLE_MOCK_BANK === 'true'
  ? next() : res.status(404).json({ message: 'Mock bank is disabled.' }));

router.post('/mock/consents', endpoint(async req => {
  const { account_ids: ids, consent } = req.body;
  if (consent !== true || !Array.isArray(ids) || !ids.length || ids.length > 20 || !ids.every(isAccountId)) {
    throw new ImportError('Explicit mock consent and 1 to 20 local test accounts are required.');
  }
  const accounts = [...new Set(ids)].sort();
  const { rows } = await pool.query(
    `INSERT INTO public.finance_sync_consents (id, user_id, provider, account_ids, expires_at)
     SELECT $1, $2, $3, $4, now() + interval '1 day'
     WHERE (SELECT count(*) FROM public.accounts WHERE user_id = $2 AND id = ANY($4::bigint[])) = $5
     RETURNING id, account_ids, expires_at`,
    [randomUUID(), req.userId, mockProvider.id, accounts, accounts.length]
  );
  if (!rows.length) throw new ImportError('One or more accounts were not found.', 404);
  return rows[0];
}));

router.get('/mock/consents', endpoint(async req => {
  const { rows } = await pool.query(
    `SELECT id, account_ids, expires_at, revoked_at, last_synced_at,
            CASE WHEN revoked_at IS NOT NULL THEN 'revoked'
                 WHEN expires_at <= now() THEN 'expired' ELSE 'active' END AS status
     FROM public.finance_sync_consents WHERE user_id = $1 AND provider = $2 ORDER BY created_at DESC`,
    [req.userId, mockProvider.id]
  );
  return { consents: rows };
}));

router.delete('/mock/consents/:id', endpoint(async req => {
  const { rows } = await pool.query(
    `UPDATE public.finance_sync_consents SET revoked_at = COALESCE(revoked_at, now())
     WHERE id::text = $1 AND user_id = $2 AND provider = $3 RETURNING revoked_at`,
    [req.params.id, req.userId, mockProvider.id]
  );
  if (!rows.length) throw new ImportError('Consent not found.', 404);
  return rows[0];
}));

router.post('/mock/consents/:id/sync', endpoint(req => transact(async client => {
  const { rows } = await client.query(
    `SELECT id, account_ids FROM public.finance_sync_consents
     WHERE id::text = $1 AND user_id = $2 AND provider = $3
       AND revoked_at IS NULL AND expires_at > clock_timestamp() FOR UPDATE`,
    [req.params.id, req.userId, mockProvider.id]
  );
  if (!rows.length) throw new ImportError('Active consent not found.', 404);
  const { id, account_ids: ids } = rows[0];
  const accounts = [];
  for (const account of [...ids].sort()) {
    const feed = await mockProvider.fetchTransactions({ consentId: id, accountId: account });
    accounts.push({ account_id: account, ...await importForAccount(client, req.userId, account, mockProvider.id, feed) });
  }
  const sync = await client.query(
    `UPDATE public.finance_sync_consents SET last_synced_at = clock_timestamp()
     WHERE id = $1 AND user_id = $2 AND expires_at > clock_timestamp() RETURNING last_synced_at`, [id, req.userId]
  );
  if (!sync.rowCount) throw new ImportError('Consent expired before sync completed.', 409);
  return { accounts, last_synced_at: sync.rows[0].last_synced_at };
})));

module.exports = router;
