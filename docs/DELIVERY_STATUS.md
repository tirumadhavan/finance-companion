# Finance Companion delivery status

Base repository `a9ed897`. Active branch `dev/financial-intelligence`. Changes and generated data are local to the E: checkout.

| Area | Repository audit | Current state |
|---|---|---|
| Accounts, transactions and transfers | Partially working. Real authenticated endpoints were present, and transaction updates did not safely handle transfer rows. | Local PostgreSQL test covers owner-scoped transaction create/edit/delete, a two-account transfer, balance reconciliation, and cross-user rejection. Transfers use their dedicated create flow. |
| Financial calculations | Partially working. Frontend aggregates used at most 100 transactions and backend clamped negative savings rates. | Signed-in monthly summary and budget filters use server-side totals. Tests cover negative and undefined rates, changes after edit/delete, and isolated totals. |
| Budgets, goals and bills | Partially working. CRUD already present. Budget view used unbounded dates against its short list. Goal charts filled in unobserved trajectories. | Budget view uses the selected category's recorded month totals. Goals distinguish targets from allocations, and new allocations enable recorded-rate scenarios. Live provider bill scheduling remains future work. |
| Balance history | Partially working. Existing range controls reconstructed unobserved balances from recent transactions. | Signed-in charts use prospective PostgreSQL snapshots. Demo controls were exercised on desktop and touch. Historical observations begin after migration and capture. |
| Interface | Existing emerald glass interface in code. | Existing layout and chart styling retained. Added loading and no-history states and keyboard interaction for balance inspection. |
| Synthetic dataset | Working in Windows Python 3.12. | Seed 42 regenerated 64,260 transactions and 1,826 labelled anomalies. Existing generator retained. |
| Inference and Insights | Missing in the FastAPI scaffold. | Internal estimate and alert routes, explanations, historical ranges, common merchants, category changes, and cash-flow scenarios added. |
| Assistant | Missing. | Deterministic spending, change, cash-flow, purchase and goal questions use app figures. Optional provider interface documented. |
| Categorisation | Model missing. | Offline baseline evaluated. App-assisted categorisation and learning from user corrections remain pending. |
| Bank integration | Architecture draft only. | Local mock consent/import/revocation APIs and CSV import UI. Provider onboarding, automated production sync, provider reconciliation and real connection remain future work. |
| Auth and launch | Session restoration present in React. No automated backend isolation suite. | Local signed-token and PostgreSQL isolation tests added. Hosted Supabase login, real callbacks, production policies and deployment require a separate test environment and launch review. |

Verified on Windows with nine Python tests, the Express/PostgreSQL integration test including real loopback FastAPI, a frontend typecheck and build, and a desktop and touch demo smoke run. No production migrations or external provider requests were made. Model and pipeline evidence is in [Model evaluation](MODEL_EVALUATION.md). Bank rollout gates are in [Bank synchronisation](ACCOUNT_AGGREGATOR_ARCHITECTURE.md).
