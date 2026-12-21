-- Prospective portfolio observations. Legacy balances cannot be reconstructed reliably.
CREATE TABLE IF NOT EXISTS public.balance_snapshots (
  user_id uuid NOT NULL,
  observation_date date NOT NULL,
  balance_paise bigint NOT NULL,
  observed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, observation_date)
);

ALTER TABLE public.balance_snapshots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.balance_snapshots FROM anon, authenticated;
