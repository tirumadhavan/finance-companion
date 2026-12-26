const { Pool } = require("pg");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

if (!process.env.DATABASE_URL) {
  console.warn("WARNING: DATABASE_URL is not set in backend/.env!");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_TLS === 'disable' ? false : {
    rejectUnauthorized: true,
    ca: process.env.DATABASE_CA || undefined,
  },
  connectionTimeoutMillis: 10000
});

pool.on("error", (err) => {
  console.error("Unexpected database error:", err.message);
});

module.exports = pool;
