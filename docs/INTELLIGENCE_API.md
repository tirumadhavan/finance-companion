# Financial intelligence API

Express endpoints require the verified Supabase access token as `Authorization: Bearer …`. Results use authenticated user-scoped records. Integer paise values in the summary may be serialized as decimal strings.

| Method and path | Result |
|---|---|
| GET `/api/insights/summary` | Recorded monthly income, expenses, net cash flow, savings rate, category spending, recent activity, bills and goal totals. |
| POST `/api/insights/balance-history` | Records the current portfolio balance for today's India business date and returns actual observations from the past year. |
| POST `/api/insights/chat` | Authenticated private local chat. Accepts a question, optional previous lookup and question, and an amount-masking preference. Returns a grounded answer and validated follow-up context. |
| GET `/api/insights/predictions` | Statistical spending estimates, historical low/high ranges, recurring-merchant candidates, category changes, and unusual expense comparisons. |
| POST `/api/imports/csv` | Imports valid CSV rows in one database transaction and returns imported and duplicate counts. |
| POST/GET `/api/imports/mock/consents` | Creates with explicit consent or lists the user's mock authorizations and sync state. |
| POST `/api/imports/mock/consents/:id/sync` | Imports the fictional provider feed for all explicitly authorized accounts. |
| DELETE `/api/imports/mock/consents/:id` | Revokes authorization for future syncs. |

The summary month follows Asia/Kolkata and excludes future dates, transfers, and existing goal-allocation ledger entries. A savings rate is undefined when income is zero. History availability is reported separately. The portfolio balance chart begins when the app first captures an observation. Period comparisons use the first and last available observations.

The internal FastAPI endpoint `POST /api/v1/inference` accepts `as_of` and a bounded array of `date`, `amount_paise`, `type`, `category`, and optional `merchant` fields. It requires `X-Internal-Secret`. Express sends information to the configured IPv4 loopback endpoint and exposes a 503 on service failure. A successful result can include `forecast: null` and a readable reason.

## CSV import

Select the account in Transactions and download the template. Use the exact column order.

```csv
external_id,date,type,amount_paise,category,description
statement-887,2026-11-26,expense,12900,Food & Dining,"Lunch, with tea"
```

Supply stable source transaction IDs, ISO dates, integer positive paise, and `income` or `expense`. Import up to 500 rows per request. Use an opening balance that precedes the imported activity since the import applies the net balance change. Keep internal transfers out of the CSV and record them through the transfer flow. Repeating an unchanged source ID on the same account is safe. Changed data for an existing ID returns HTTP 409 and rolls back the batch. CSV and the mock adapter use independent ID namespaces. Previously imported IDs stay reserved after ledger edits.

## Assistant extension

The current assistant selects read-only rules over recorded summaries, balances, bills and goals. Scenario questions require explicit spending or savings amounts. An optional future provider can implement `interpret(question) -> { intent, amountPaise?, goalId? }` behind the assistant boundary. Validate that result and keep money calculations and rendering on trusted app data. A provider can first be limited to intent classification over text with sensitive details removed. Separate opt-in is required before sending real financial information or user-provided private details to an external provider.
