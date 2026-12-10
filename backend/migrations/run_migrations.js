const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

async function runMigration() {
  const sqlPath = path.join(__dirname, '001_align_schema.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  console.log('Applying additive migration 001_align_schema.sql...');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log('Migration applied successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
