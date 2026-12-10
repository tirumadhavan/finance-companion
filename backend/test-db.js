
const db = require("./config/database");

const result = db.prepare("SELECT 1 AS connected").get();

console.log("Database test result:", result);

db.close();
