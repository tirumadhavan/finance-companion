# Finance Companion

Finance Companion is a personal finance dashboard for tracking accounts, transactions, budgets, savings goals, and upcoming bills. It includes spending and cash-flow charts and an insights view.

The app uses React and Vite for the frontend, Express for the API, Supabase for authentication, and PostgreSQL for finance data. Bank account aggregation is planned. The experimental Python ML service is separate from the app.

## Local setup

1. Copy each folder's .env.example to .env in the same folder. Set the Supabase project URL and browser-safe anon or publishable key in frontend/.env. Set the PostgreSQL connection string and matching Supabase URL in backend/.env. Keep database credentials and any legacy JWT signing secret on the backend.
2. Use a development database with the Finance Companion base schema already in place. The SQL under backend/migrations adjusts existing tables and cannot initialize an empty database.
3. From backend, run npm ci and npm start. The API listens on http://localhost:5000 by default.
4. In a separate terminal, from frontend, run npm ci and npm run dev. Open http://localhost:3000.

The endpoint at http://localhost:5000/api/health checks the database connection. See docs/ACCOUNT_AGGREGATOR_ARCHITECTURE.md for the proposed bank integration and backend/ml-service/README.md for the experimental service.
