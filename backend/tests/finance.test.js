const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { once } = require('node:events');
const { test } = require('node:test');
const { SignJWT } = require('jose');
const { PGlite } = require('@electric-sql/pglite');

const user = '00000000-0000-4000-8000-000000000001';
const other = '00000000-0000-4000-8000-000000000002';

test('authenticated PostgreSQL routes reconcile balances and isolate each user', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  for (const file of ['000_base_schema', '001_align_schema', '002_balance_snapshots', '003_imports', '004_goal_contributions']) {
    await db.exec(await readFile(join(__dirname, '../migrations', file + '.sql'), 'utf8'));
  }

  // Use real PostgreSQL SQL and the Express application with a local test auth issuer.
  const query = async (...args) => {
    const result = await db.query(...args);
    return { ...result, rowCount: result.rows.length || result.affectedRows || 0 };
  };
  const poolPath = require.resolve('../config/db');
  require.cache[poolPath] = { exports: { query, connect: async () => ({ query, release() {} }) } };
  process.env.SUPABASE_URL = 'http://127.0.0.1:54321';
  process.env.SUPABASE_JWT_SECRET = 'test-key-only-not-deployed-to-any-project';
  process.env.ENABLE_MOCK_BANK = 'true';
  const app = require('../server');
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');

  const token = async sub => new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'HS256' })
    .setIssuer(process.env.SUPABASE_URL + '/auth/v1').setAudience('authenticated')
    .setSubject(sub).setExpirationTime('5m').sign(new TextEncoder().encode(process.env.SUPABASE_JWT_SECRET));
  const [ownerToken, otherToken] = await Promise.all([token(user), token(other)]);
  const api = async (path, bearer, method = 'GET', data) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    return [response.status, await response.json()];
  };
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  await query(`INSERT INTO public.accounts (user_id, name, account_type, balance_paise)
    VALUES ($1, 'Primary', 'savings', 100000), ($1, 'Second', 'savings', 0), ($2, 'Other', 'savings', 200000)`, [user, other]);
  assert.equal((await api('/insights/summary'))[0], 401);
  assert.equal((await api('/insights/chat', null, 'POST', { question: 'Show spending' }))[0], 401);
  assert.equal((await api('/transactions', otherToken))[1].transactions.length, 0);
  if (process.env.TEST_LIVE_CHAT === 'true') {
    const previousMonth = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 2, 12)).toISOString().slice(0, 10);
    await query(`INSERT INTO public.transactions
      (user_id, account_id, type, amount_paise, category, transaction_date)
      VALUES ($1, 1, 'expense', 31000, 'Groceries', $3),
             ($2, 3, 'expense', 99900, 'Groceries', $3),
             ($1, 1, 'expense', 47000, 'Groceries', $4)`, [user, other, previousMonth, day]);
    const question = 'How much money went to groceries this month?';
    const first = await api('/insights/chat', ownerToken, 'POST', { question });
    assert.equal(first[0], 200, JSON.stringify(first));
    assert.match(first[1].answer, /₹470/);
    const follow = { question: 'And last month?', previous: first[1].plan, lastQuestion: question };
    const second = await api('/insights/chat', ownerToken, 'POST', follow);
    assert.equal(second[0], 200, JSON.stringify(second));
    assert.match(second[1].answer, /₹310/);
    const masked = await api('/insights/chat', otherToken, 'POST', { ...follow, hidden: true });
    assert.equal(masked[0], 200, JSON.stringify(masked));
    assert.match(masked[1].answer, /₹ ••••••/);
    assert.doesNotMatch(masked[1].answer, /₹310|₹999/);
    const isolated = await api('/insights/chat', otherToken, 'POST', follow);
    assert.equal(isolated[0], 200, JSON.stringify(isolated));
    assert.match(isolated[1].answer, /₹999/);
    assert.doesNotMatch(isolated[1].answer, /₹310/);
    await query('DELETE FROM public.transactions WHERE category = $1', ['Groceries']);
    await db.exec('ALTER TABLE public.transactions ALTER COLUMN id RESTART WITH 1;');
  }
  const otherAccountAttempt = await api('/transactions', ownerToken, 'POST',
    { account_id: '3', type: 'expense', amount_paise: 4000, transaction_date: day, category: 'Food' });
  assert.equal(otherAccountAttempt[0], 404);
  for (const [type, amount] of [['income', 4000], ['expense', 8000]]) {
    const response = await api('/transactions', ownerToken, 'POST',
      { account_id: '1', type, amount_paise: amount, transaction_date: day, category: 'Food' });
    assert.equal(response[0], 201, JSON.stringify(response));
  }
  assert.equal((await api('/accounts/transfer', ownerToken, 'POST',
    { from_account_id: '1', to_account_id: '2', amount_paise: 2500, date: day }))[0], 200);

  let [, data] = await api('/insights/summary', ownerToken);
  assert.equal(data.summary.savings_rate, -100);
  assert.equal(String(data.summary.monthly_expenses_paise), '8000');
  assert.equal(String(data.summary.total_balance_paise), '96000');
  assert.equal((await api('/insights/summary', otherToken))[1].summary.savings_rate, null);
  assert.equal((await api('/insights/summary', otherToken))[1].summary.has_current_month_history, false);
  assert.equal((await api('/transactions/2', otherToken, 'PUT', { amount_paise: 2000 }))[0], 404);
  assert.equal((await api('/transactions/2', otherToken, 'DELETE'))[0], 404);
  assert.equal((await api('/transactions/2', ownerToken, 'PUT', { amount_paise: 3000 }))[0], 200);
  assert.equal((await api('/insights/summary', ownerToken))[1].summary.savings_rate, 25);
  assert.equal((await api('/transactions/2', ownerToken, 'DELETE'))[0], 200);
  assert.equal((await api('/insights/summary', ownerToken))[1].summary.savings_rate, 100);
  if (process.env.TEST_LIVE_ML === 'true') {
    process.env.ML_INTERNAL_SECRET = 'local-integration-fixture';
    const priorMonths = Array.from({ length: 3 }, (_, index) => {
      const [year, month] = day.split('-').map(Number);
      return new Date(Date.UTC(year, month - 2 - index, 28)).toISOString().slice(0, 10);
    });
    for (const date of priorMonths) {
      await query(`INSERT INTO public.transactions
        (user_id, account_id, type, amount_paise, category, transaction_date)
        VALUES ($1, 1, 'expense', 1700, 'Food', $3), ($2, 3, 'expense', 99999, 'Food', $3)`, [user, other, date]);
    }
    const prediction = await api('/insights/predictions', ownerToken);
    assert.equal(prediction[0], 200, JSON.stringify(prediction));
    assert.equal(prediction[1].forecast.next_month_paise, 1700);
    assert.equal((await api('/insights/predictions', otherToken))[1].forecast.next_month_paise, 99999);
  }

  const snapshots = await api('/insights/balance-history', ownerToken, 'POST');
  assert.equal(snapshots[0], 200, JSON.stringify(snapshots));
  assert.equal(snapshots[1].observations.length, 1);
  assert.equal(String(snapshots[1].observations[0].balance_paise), '104000');

  const csv = 'external_id,date,type,amount_paise,category,description\nfixture-1,' + day + ',expense,1000,Food,"Lunch, with tea"';
  const importCsv = csv => api('/imports/csv', ownerToken, 'POST', { account_id: '1', csv });
  assert.deepEqual(await importCsv(csv), [200, { imported: 1, duplicates: 0 }]);
  assert.deepEqual(await importCsv(csv), [200, { imported: 0, duplicates: 1 }]);
  assert.equal((await importCsv(csv.replace('1000', '2000')))[0], 409);
  assert.equal((await api('/imports/csv', otherToken, 'POST', { account_id: '1', csv }))[0], 404);

  const budget = await api('/budgets', ownerToken, 'POST', { category: 'Food', limit_paise: 2000, start_date: day });
  assert.equal(budget[0], 201, JSON.stringify(budget));
  const budgets = await api('/budgets', ownerToken);
  const { answerQuestion } = require('../services/financeChat');
  const foodBudget = { action: 'budgets', period: 'this_month', filter: 'Food', amount: '' };
  assert.match(await answerQuestion({ query }, user, foodBudget, { question: 'Food budget', today: day }), /₹10 left to spend/);
  assert.match(await answerQuestion({ query }, other, foodBudget, { question: 'Food budget', today: day }), /couldn’t find a budget/);
  assert.equal(String(budgets[1].budgets[0].spent_paise), '1000');
  const goal = await api('/goals', ownerToken, 'POST', { name: 'Fixture goal', target_paise: 9000 });
  assert.equal(goal[0], 201, JSON.stringify(goal));
  const goalPath = '/goals/' + goal[1].goal.id + '/contribute';
  const [year, month] = day.split('-').map(Number);
  for (const offset of [2, 3]) {
    const date = new Date(Date.UTC(year, month - offset, 10)).toISOString().slice(0, 10);
    const contribution = await api(goalPath, ownerToken, 'POST', { account_id: '1', amount_paise: 1500, date });
    assert.equal(contribution[0], 200, JSON.stringify(contribution));
  }
  const goals = await api('/goals', ownerToken);
  assert.equal(goals[0], 200, JSON.stringify(goals));
  assert.equal(String(goals[1].goals[0].monthly_contribution_paise), '1000');
  const trip = { ...foodBudget, filter: 'Fixture goal' };
  assert.match(await answerQuestion({ query }, user, trip, { question: 'How much more must I save?', today: day }), /₹60 still to save/);
  const tripResponse = await api('/insights/chat', ownerToken, 'POST', { question: 'how much more must i save for the fixture goal budget' });
  assert.equal(tripResponse[0], 200, JSON.stringify(tripResponse));
  assert.match(tripResponse[1].answer, /₹60 still to save/);
  assert.equal(String(goals[1].goals[0].saved_paise), '3000');
  assert.equal(String((await api('/insights/summary', ownerToken))[1].summary.monthly_expenses_paise), '1000');
  const consent = await api('/imports/mock/consents', ownerToken, 'POST', { account_ids: ['1', '2'], consent: true });
  assert.equal(consent[0], 200, JSON.stringify(consent));
  const path = '/imports/mock/consents/' + consent[1].id;
  assert.equal((await api(path + '/sync', otherToken, 'POST'))[0], 404);
  const sync = await api(path + '/sync', ownerToken, 'POST');
  assert.equal(sync[0], 200, JSON.stringify(sync));
  assert.deepEqual(sync[1].accounts.map(account => account.imported), [1, 1]);
  assert.deepEqual((await api(path + '/sync', ownerToken, 'POST'))[1].accounts.map(account => account.duplicates), [1, 1]);
  assert.equal((await api(path, ownerToken, 'DELETE'))[0], 200);
  assert.equal((await api(path + '/sync', ownerToken, 'POST'))[0], 404);
});
