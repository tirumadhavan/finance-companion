const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const pool = require('./config/db');

// Route imports
const authRouter = require('./routes/auth');
const accountsRouter = require('./routes/accounts');
const transactionsRouter = require('./routes/transactions');
const budgetsRouter = require('./routes/budgets');
const goalsRouter = require('./routes/goals');
const billsRouter = require('./routes/bills');
const insightsRouter = require('./routes/insights');
const importsRouter = require('./routes/imports');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS configuration for local frontend development
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Public root
app.get('/', (req, res) => {
  res.json({
    service: 'Finance Companion Secure API',
    status: 'online',
    version: '1.0.0'
  });
});

// Public health endpoint
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT NOW() AS database_time, current_database() AS database_name'
    );

    res.json({
      status: 'healthy',
      service: 'Finance Companion Backend',
      port: PORT,
      database: 'connected',
      databaseTime: result.rows[0].database_time,
      databaseName: result.rows[0].database_name,
    });
  } catch (error) {
    console.error('Database health check failed:', error.message);
    res.status(500).json({
      status: 'unhealthy',
      service: 'Finance Companion Backend',
      database: 'disconnected',
    });
  }
});

// Mount modular API routers
app.use('/api', authRouter); // includes /api/me
app.use('/api/accounts', accountsRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/budgets', budgetsRouter);
app.use('/api/goals', goalsRouter);
app.use('/api/bills', billsRouter);
app.use('/api/insights', insightsRouter);
app.use('/api/imports', importsRouter);

// 404 handler for undefined API routes (Express 5 compatible)
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route ${req.method} ${req.originalUrl} not found.`
  });
});

// Global error handler - never leaks database internal details or secrets to client
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({
    success: false,
    message: 'An unexpected internal server error occurred.'
  });
});

if (require.main === module) app.listen(PORT, '127.0.0.1', () => {
  console.log(`Finance Companion backend running on http://localhost:${PORT}`);
});

module.exports = app;
