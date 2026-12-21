# Bank synchronisation

Finance Companion currently supports a local mock provider and manual CSV import. Direct customer bank data access requires a compliant Account Aggregator arrangement. RBI defines an FIU as an entity registered with and regulated by a financial sector regulator. Finance Companion's FIU eligibility is unestablished. Setu describes itself as a Technical Service Provider and requires eligibility documentation and onboarding through Sahamati for regulated FIUs. Setu's sandbox can exercise mock data sharing, with production credentials gated by review and onboarding.

[Reserve Bank of India Account Aggregator Directions, 2025](https://www.rbi.org.in/SCRIPTS/BS_ViewMasDirections.aspx?id=12936) · [Setu FIU onboarding](https://docs.setu.co/data/account-aggregator/licenses-and-go-live/go-live) · [Setu sandbox quickstart](https://docs.setu.co/data/account-aggregator/quickstart)

## Local flow

1. Set `ENABLE_MOCK_BANK=true` only against a disposable test database. The mock creates synthetic debit activity in the selected accounts.
2. Send `POST /api/imports/mock/consents` with `{"account_ids":["1","2"],"consent":true}`. Mock consent lasts one day.
3. Use the returned ID for `POST /api/imports/mock/consents/:id/sync`. The adapter normalises feed rows and reconciliation imports them atomically with balance updates. The database uses user, provider, account and external transaction ID for deduplication. A changed payload for an existing ID requires reconciliation and returns a conflict.
4. List consents and last successful sync with `GET /api/imports/mock/consents`. Revoke with `DELETE /api/imports/mock/consents/:id`. Revoked or expired authorizations block new syncs. Revocation preserves the already imported ledger. The UI provides the CSV fallback in Transactions.

## Production path

1. Confirm FIU eligibility or obtain written agreement with a regulated FIU and legal review of the app's role, allowed use, retention and revocation obligations. Confirm current terms, costs, permitted use, and provider coverage before registration.
2. Obtain approval for any provider onboarding and external sandbox involvement. Validate consent scopes and expiry, verified callbacks, real provider identifiers, pagination, recovery and audit events with fictional data.
3. Add provider cursor management, explicit matching of imported transfer legs, balance snapshots as separate observations, and reconciliation for pending-to-cleared changes and provider corrections. Test revocation during sync and deletion or retention requests through the complete lifecycle.
4. Verify production Supabase policies, credential management, observability, backups, deletion controls, privacy disclosures and end-to-end isolation. Require explicit approval for launch and any real bank connection.

Account discovery, authentication and consent approval should occur in the approved provider flow. Finance Companion handles only the scopes and data required by the agreed integration.
