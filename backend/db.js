const mysql = require("mysql2");

/**
 * IMPORTANT:
 * Use the EXISTING database: chatbot_db
 * Do NOT change table names
 */
const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "Aadhi@2004", // Fallback for dev
  database: process.env.DB_NAME || "chatbot_db"
});

db.connect(err => {
  if (err) {
    console.error("❌ MySQL connection error:", err);
    process.exit(1);
  }
  console.log("MySQL Connected");
});

module.exports = db;
