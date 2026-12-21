async function listBudgetRecords(pool, userId, start, end) {
  const { rows } = await pool.query(
    `SELECT b.id, b.category, b.limit_paise, b.period, b.start_date,
       b.alert_threshold, b.notes, b.created_at,
       COALESCE((
         SELECT SUM(t.amount_paise) FROM public.transactions t
         WHERE t.user_id = b.user_id AND t.category = b.category AND t.type = 'expense'
           AND NOT (t.category IS NOT DISTINCT FROM 'Savings' AND COALESCE(t.description, '') LIKE 'Contribution to %')
           AND t.transaction_date >= $2::date AND t.transaction_date < $3::date
       ), 0) AS spent_paise
     FROM public.budgets b WHERE b.user_id = $1 ORDER BY b.category, b.id`,
    [userId, start, end]
  );
  return rows;
}

module.exports = { listBudgetRecords };
