CREATE TABLE IF NOT EXISTS public.finance_import_keys (
  user_id uuid NOT NULL,
  provider text NOT NULL,
  account_id bigint NOT NULL,
  external_id text NOT NULL,
  payload jsonb NOT NULL,
  PRIMARY KEY (user_id, provider, account_id, external_id)
);

CREATE TABLE IF NOT EXISTS public.finance_sync_consents (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  provider text NOT NULL,
  account_ids bigint[] NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  last_synced_at timestamptz
);

ALTER TABLE public.finance_import_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_sync_consents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.finance_import_keys, public.finance_sync_consents FROM anon, authenticated;
