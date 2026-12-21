const actions = ['spending', 'category', 'merchant', 'income', 'cash_flow', 'balance', 'purchase', 'goals', 'budgets', 'bills', 'compare', 'help'];
const periods = ['this_month', 'last_month', 'last_30_days', 'last_3_months', 'this_year'];

function validatePlan(value) {
  if (!value || !actions.includes(value.action) || !periods.includes(value.period) ||
      typeof value.filter !== 'string' || typeof value.amount !== 'string') return null;
  return { action: value.action, period: value.period, filter: value.filter.trim().slice(0, 80),
    amount: value.amount.trim().slice(0, 32) };
}

const instructions = [
  'Translate the user turn into a financial lookup. Return one JSON object with these four string fields: action, period, filter, amount.',
  'Actions: ' + actions.join(', ') + '. Periods: ' + periods.join(', ') + '.',
  'Never answer with financial figures. The finance app looks up and calculates all results.',
  'Use the previous resolved lookup to understand follow-ups, e.g. "what about last month?" retains the subject and changes the period.',
  'spending is total expenses and top categories. category is expenses for a named category. merchant is expenses for a named shop or service.',
  'cash_flow is recorded income minus expenses. balance is current cash. purchase is a hypothetical rupee purchase.',
  'goals is savings goal progress, optionally using a monthly contribution. budgets looks up a spending limit. bills lists unpaid bills.',
  'compare compares the selected period with the immediately preceding period. Preserve the subject if the user refers to it.',
  'For compare set filter to the earlier subject or empty for total spending. For category/merchant use the exact name mentioned, not a description.',
  'Use amount only for purchase or a goal scenario. Copy the amount verbatim without a currency symbol. Use empty filter and amount when unspecified.',
  'Default period is this_month. Use help when the request is outside these lookups or needs clarification.',
  'Example: {"question":"How much did I spend on food?"} -> {"action":"category","period":"this_month","filter":"food","amount":""}.',
  'Example: {"question":"Can I spend ₹5,000?"} -> {"action":"purchase","period":"this_month","filter":"","amount":"5000"}.',
  'Follow-up example: {"question":"And last month?","previous_lookup":{"action":"category","period":"this_month","filter":"food","amount":""}} -> {"action":"category","period":"last_month","filter":"food","amount":""}.'
].join('\n');

async function planQuestion(question, previous, lastQuestion, signal) {
  const budget = question.match(/\b(?:for|on|in)\s+(?:the\s+|my\s+)?(.+?)\s+budget\b/i);
  if (budget) return { action: 'budgets', period: /\blast month\b/i.test(question) ? 'last_month' : 'this_month', filter: budget[1].trim().slice(0, 80), amount: '' };
  const secret = process.env.ML_INTERNAL_SECRET;
  if (!secret) throw new Error('Local chat token is not configured');
  const response = await fetch('http://127.0.0.1:8089/plan', {
    method: 'POST',
    redirect: 'error',
    signal,
    headers: { 'Content-Type': 'application/json', 'X-Internal-Secret': secret },
    body: JSON.stringify({
      instructions,
      turn: JSON.stringify({ question, previous_lookup: previous, previous_question: lastQuestion }),
    }),
  });
  if (!response.ok) throw new Error('Local model request failed');
  const plan = validatePlan(await response.json());
  if (!plan) throw new Error('Local model returned an invalid lookup');
  if (/\b(?:budget|budgets)\b/i.test(question) && (plan.action === 'goals' || plan.action === 'help')) {
    return { ...plan, action: 'budgets', filter: plan.filter.replace(/\bbudgets?\b/gi, '').trim() };
  }
  // Explicit purchase scenarios must not be mistaken for savings contributions.
  if (plan.action === 'goals' && /\b(?:spend|buy|purchase)\b/i.test(question) && !/\b(?:goal|save|contribute)\b/i.test(question)) {
    return { ...plan, action: 'purchase', filter: '' };
  }
  return plan;
}

module.exports = { planQuestion, validatePlan };
