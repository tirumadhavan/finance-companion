const { parse } = require('csv-parse/sync');

class ImportError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const fields = ['external_id', 'date', 'type', 'amount_paise', 'category', 'description'];

function parseImportCsv(csv) {
  if (typeof csv !== 'string') throw new ImportError('CSV text is required.');
  let rows;
  try {
    rows = parse(csv, { bom: true, trim: true, skip_empty_lines: true, max_record_size: 4096,
      columns: header => {
        if (header.join(',') !== fields.join(',')) throw new Error('Unexpected columns');
        return header;
      } });
  } catch {
    throw new ImportError('Use the documented CSV header and valid CSV quoting.');
  }
  if (!rows.length || rows.length > 500) throw new ImportError('Import between 1 and 500 rows at a time.');
  return rows.map((row, index) => {
    const parsedDate = new Date(row.date + 'T00:00:00Z');
    const amount = Number(row.amount_paise);
    if (!row.external_id || row.external_id.length > 150 || !row.category || row.category.length > 150 ||
        row.description.length > 500 || !['income', 'expense'].includes(row.type) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !Number.isFinite(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== row.date || !/^\d+$/.test(row.amount_paise) ||
        !Number.isSafeInteger(amount) || amount <= 0) {
      throw new ImportError(`Invalid import values on CSV row ${index + 2}.`);
    }
    return { ...row, amount_paise: amount };
  });
}

async function importForAccount(client, userId, accountId, provider, rows) {
  const account = await client.query(
    'SELECT id FROM public.accounts WHERE user_id = $1 AND id = $2 FOR UPDATE',
    [userId, accountId]
  );
  if (!account.rowCount) throw new ImportError('Account not found.', 404);
  let change = 0n;
  let imported = 0;
  for (const row of rows) {
    const key = [userId, provider, accountId, row.external_id];
    const inserted = await client.query(
      `INSERT INTO public.finance_import_keys (user_id, provider, account_id, external_id, payload)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
      [...key, JSON.stringify(row)]
    );
    if (!inserted.rowCount) {
      const { rows: matches } = await client.query(
        `SELECT payload = $5::jsonb AS identical FROM public.finance_import_keys
         WHERE user_id = $1 AND provider = $2 AND account_id = $3 AND external_id = $4`,
        [...key, JSON.stringify(row)]
      );
      if (!matches[0]?.identical) throw new ImportError('An external transaction ID already exists with different data.', 409);
      continue;
    }
    await client.query(
      `INSERT INTO public.transactions (user_id, account_id, type, amount_paise, category, description, transaction_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'cleared')`,
      [userId, accountId, row.type, row.amount_paise, row.category, row.description, row.date]
    );
    change += BigInt(row.amount_paise) * (row.type === 'income' ? 1n : -1n);
    imported++;
  }
  if (imported) await client.query(
    'UPDATE public.accounts SET balance_paise = balance_paise + $3, updated_at = NOW() WHERE user_id = $1 AND id = $2',
    [userId, accountId, change.toString()]
  );
  return { imported, duplicates: rows.length - imported };
}

const mockProvider = {
  id: 'mock',
  async fetchTransactions() {
    return [{ external_id: 'sample-1', date: '2024-01-15', type: 'expense',
      amount_paise: 24900, category: 'Food & Dining', description: 'Fictional mock purchase' }];
  },
};

module.exports = { ImportError, importForAccount, mockProvider, parseImportCsv };
