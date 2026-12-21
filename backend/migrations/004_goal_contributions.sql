CREATE TABLE IF NOT EXISTS public.goal_contributions (
  user_id uuid NOT NULL,
  goal_id bigint NOT NULL,
  transaction_id bigint PRIMARY KEY,
  contributed_on date NOT NULL,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0)
);
CREATE INDEX IF NOT EXISTS idx_goal_contributions_history
  ON public.goal_contributions (user_id, goal_id, contributed_on);
ALTER TABLE public.goal_contributions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.goal_contributions FROM anon, authenticated;
