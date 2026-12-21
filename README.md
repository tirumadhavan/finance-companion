# Finance Companion

Finance Companion is a React and Vite dashboard with an Express API, Supabase Auth, PostgreSQL, and a loopback FastAPI service. Financial predictions use local statistical rules. Demo mode uses fictional records.

## Windows setup

Run these commands in PowerShell from the repository root on E:. Install Node.js 24, Git and uv beforehand. For authenticated development use a separate Supabase test project or local Supabase and a disposable PostgreSQL database. Frontend demo mode and the automated suites can run without hosted credentials.

```powershell
New-Item -ItemType Directory -Force .local/tmp | Out-Null
$project = (Get-Location).Path
$env:TEMP = Join-Path $project '.local/tmp'
$env:TMP = $env:TEMP
$env:UV_CACHE_DIR = Join-Path $project '.local/uv-cache'
$env:UV_PYTHON_INSTALL_DIR = Join-Path $project '.local/python'
$env:UV_PYTHON_PREFERENCE = 'only-managed'
uv python install 3.12
uv venv .local/ml-venv --python 3.12
uv pip install --python .local/ml-venv/Scripts/python.exe -r backend/ml-service/requirements.txt
npm.cmd ci --prefix backend --ignore-scripts --cache .local/npm-cache
npm.cmd ci --prefix frontend --cache .local/npm-cache
```

If uv downloads Python but Windows denies creation of its version link, point `uv venv --python` at the full `python.exe` path under `.local/python/cpython-3.12.*-windows-x86_64-none/`. The Express API uses PostgreSQL. The old SQLite utilities require a native build and are independent of the app.

1. Copy `frontend/.env.example` and `backend/.env.example` to `.env` within their respective directories. Use the same test Supabase Auth URL in both. Put the publishable/anon key in the frontend and the test PostgreSQL URL in the backend. Use a verified TLS certificate for hosted PostgreSQL. For disposable loopback PostgreSQL without TLS set `DATABASE_TLS=disable`.
2. Review the SQL in `backend/migrations`. On an empty test database apply `000_base_schema.sql` first, then `001_align_schema.sql`, `002_balance_snapshots.sql`, `003_imports.sql`, and `004_goal_contributions.sql` in order. For a plain PostgreSQL test instance create the `anon` and `authenticated` NOLOGIN roles first. For an existing test copy inspect the schema and apply additive changes only. Sign in with dedicated test users.
3. Generate a shared development ML token, store it in `backend/.env` as `ML_INTERNAL_SECRET` and set the matching environment variable in the terminal that starts FastAPI. Keep that terminal local and the token server-side.
4. From the repository root in one PowerShell terminal, start the ML service.

```powershell
Push-Location backend/ml-service
& ../../.local/ml-venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

5. From the root in separate terminals, run `npm.cmd start --prefix backend` and `npm.cmd run dev --prefix frontend`. Open [Finance Companion](http://127.0.0.1:3000). Demo mode is available from the landing page.

## Verification

```powershell
npm.cmd test --prefix backend
npm.cmd run lint --prefix frontend
npm.cmd run build --prefix frontend
Push-Location backend/ml-service
& ../../.local/ml-venv/Scripts/python.exe -m pytest -q
& ../../.local/ml-venv/Scripts/python.exe -m app.data.generate_dataset --users 100 --months 18 --seed 42
& ../../.local/ml-venv/Scripts/python.exe -m app.evaluate
Pop-Location
```

The backend test uses a disposable in-memory PostgreSQL instance and locally signed fixture tokens. To include the live Express-to-FastAPI check, run a separate FastAPI test process with `ML_INTERNAL_SECRET=local-integration-fixture` and set `$env:TEST_LIVE_ML='true'` in the terminal running backend tests.

See [API reference](docs/INTELLIGENCE_API.md), [evaluation](docs/MODEL_EVALUATION.md), [private AI chat setup](docs/PRIVATE_CHAT.md), and [bank integration](docs/ACCOUNT_AGGREGATOR_ARCHITECTURE.md).
