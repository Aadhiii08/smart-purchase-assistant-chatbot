const mysql = require("mysql2");
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

const alterSql = "ALTER TABLE products ADD COLUMN amazon_url VARCHAR(500)";

db.query(alterSql, (err, result) => {
    if (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
            console.log("Column amazon_url already exists.");
        } else {
            console.error(err);
        }
    } else {
        console.log("Column amazon_url added successfully.");
    }
    db.end();
});
