# Finance Companion — Python ML Service & Synthetic Dataset Engine

This is the dedicated Python Machine Learning and Financial Intelligence service for Finance Companion. It operates as an internal microservice alongside the Express Node.js backend.

---

## 1. Environment & Tech Stack

- **Python Runtime**: Python 3.12 (64-bit)
The running service uses deterministic statistical baselines. Model comparisons run offline via `python -m app.evaluate` after dataset generation. See [evaluation results](../../docs/MODEL_EVALUATION.md) for the retained methods and synthetic-data limits.

- **Key Dependencies**:
  - `numpy` & `pandas`: Vectorized time series processing and rolling financial feature engineering.
  - `scikit-learn`: Isolation Forest anomaly detection and linear/ensemble forecasting.
  - `faker`: Realistic localized Indian entities, merchants, and user demographics.
  - `fastapi` & `uvicorn`: High-performance asynchronous internal API server.
  - `pytest`: Automated data integrity, accounting balance, and endpoint testing.
  - `matplotlib`: Offline financial trajectory chart generation.

---

## 2. Directory Structure

```
backend/ml-service/
├── app/
│   ├── core/
│   │   └── config.py              # Environment configuration & internal token verification
│   ├── data/
│   │   ├── generator.py           # 6-archetype Indian personal finance dataset generator
│   │   ├── validator.py           # Domain accounting rules & integrity validator
│   │   └── generate_dataset.py    # CLI runner to export CSV outputs
│   └── main.py                    # Minimal FastAPI service & health-check
├── datasets/                      # Generated CSV datasets (gitignored / reproducible via seed)
│   ├── transactions_raw.csv
│   ├── users_metadata.csv
│   ├── monthly_aggregated.csv
│   └── anomalies_ground_truth.csv
├── tests/
│   ├── test_api.py                # FastAPI endpoint authorization & health tests
│   └── test_generator.py          # Seed reproducibility, transfer & aggregation tests
├── requirements.txt               # Pinned package versions
├── venv/                          # Isolated virtual environment
└── README.md
```

---

## 3. Windows CMD Commands

### A. Environment Setup

```cmd
:: 1. Navigate to the service folder
cd /d "E:\Finance-Companion-Intelligence\backend\ml-service"

:: 2. Create the virtual environment using Python 3.12 (or uv venv)
uv venv venv --python 3.12

:: 3. Install dependencies
venv\Scripts\pip.exe install -r requirements.txt
```

### B. Run Synthetic Dataset Generation

```cmd
:: Generates 100 users over 18 months with 3% controlled anomalies (Seed 42)
set PYTHONPATH=.
venv\Scripts\python.exe -m app.data.generate_dataset --users 100 --months 18 --seed 42
```

Outputs are saved to `backend/ml-service/datasets/`:
1. `transactions_raw.csv` (~64,000+ categorized transactions in integer paise).
2. `users_metadata.csv` (100 user profiles across 6 financial archetypes).
3. `monthly_aggregated.csv` (1,800 monthly rows with income, expenses, net cash flow, true savings rates).
4. `anomalies_ground_truth.csv` (1,800+ labeled anomaly events with cause descriptions).

### C. Run the Pytest Test Suite

```cmd
set PYTHONPATH=.
venv\Scripts\pytest.exe tests -v
```

### D. Start the Internal FastAPI Service

```cmd
set PYTHONPATH=.
venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
```

---

## 4. Security & Internal Service Authentication

1. **Internal Only**: The service binds to `127.0.0.1:8000` and is **never** exposed to the frontend browser or public internet.
2. **Service-to-Service Token**: Set `ML_INTERNAL_SECRET` in the environment before starting the service. `/api/v1/status` and `POST /api/v1/inference` require the matching `X-Internal-Secret` header and reject requests if the token is unset or invalid.
3. **Zero Supabase Superuser Privileges**: The ML service never queries the PostgreSQL database directly; Express passes user-scoped data payloads directly after token authentication.

