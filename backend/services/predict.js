async function predict(pool, userId, asOf) {
  const token = process.env.ML_INTERNAL_SECRET;
  const endpoint = process.env.ML_INTERNAL_URL || 'http://127.0.0.1:8000';
  const url = new URL('/api/v1/inference', endpoint);
  if (!token || url.protocol !== 'http:' || url.hostname !== '127.0.0.1') {
    throw new Error('Loopback inference is not configured.');
  }

  const { rows } = await pool.query(
    `SELECT transaction_date::date::text AS date, amount_paise, type, category, LEFT(LOWER(TRIM(merchant)), 150) AS merchant
     FROM public.transactions
     WHERE user_id = $1 AND type IN ('income', 'expense')
       AND NOT (category IS NOT DISTINCT FROM 'Savings' AND COALESCE(description, '') LIKE 'Contribution to %')
       AND transaction_date >= date_trunc('month', $2::date) - INTERVAL '3 months'
       AND transaction_date < $2::date + 1
     ORDER BY transaction_date, id
     LIMIT 20001`,
    [userId, asOf]
  );
  if (rows.length > 20000) return { forecast: null, categories: {}, unusual_spending: [], reason: 'The recorded history exceeds the local inference limit.' };
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-Internal-Secret': token },
    body: JSON.stringify({
      as_of: asOf,
      transactions: rows.map(row => ({
        date: row.date,
        amount_paise: Number(row.amount_paise),
        type: row.type,
        category: (row.category || 'Other').slice(0, 150),
        merchant: row.merchant || null,
      })),
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Inference service request failed.');
  return response.json();
}

module.exports = { predict };
