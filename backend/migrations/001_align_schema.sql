-- 001_align_schema.sql
-- Additive, safe, idempotent schema alignment for Finance Companion

-- 1. Accounts table additions
ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS mask text,
  ADD COLUMN IF NOT EXISTS color text,
  ADD COLUMN IF NOT EXISTS credit_limit_paise bigint DEFAULT 0;

-- 2. Transactions table additions
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS merchant text,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS to_account_id bigint REFERENCES public.accounts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'cleared';

-- 3. Budgets table additions
ALTER TABLE public.budgets
  ADD COLUMN IF NOT EXISTS alert_threshold numeric DEFAULT 0.8,
  ADD COLUMN IF NOT EXISTS notes text;

-- 4. Savings Goals table additions
ALTER TABLE public.savings_goals
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS color text,
  ADD COLUMN IF NOT EXISTS icon_name text,
  ADD COLUMN IF NOT EXISTS notes text;

-- 5. Bills table additions
ALTER TABLE public.bills
  ADD COLUMN IF NOT EXISTS merchant text,
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS cadence text DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS auto_pay boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS paid_date date;

-- 6. Indexes for user-scoped queries performance & security
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON public.accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON public.transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions(transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_budgets_user_id ON public.budgets(user_id);
CREATE INDEX IF NOT EXISTS idx_savings_goals_user_id ON public.savings_goals(user_id);
CREATE INDEX IF NOT EXISTS idx_bills_user_id ON public.bills(user_id);
CREATE INDEX IF NOT EXISTS idx_bills_due_date ON public.bills(due_date);
