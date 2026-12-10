
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const dataDirectory = path.join(__dirname, "..", "data");

// Create the data directory if it doesn't exist.
if (!fs.existsSync(dataDirectory)) {
  fs.mkdirSync(dataDirectory, { recursive: true });
}

const databasePath = path.join(dataDirectory, "finance.db");
const db = new Database(databasePath);

// Improve reliability for local development.
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

console.log("Finance Companion database connected.");

module.exports = db;
