const mysql = require("mysql2");
const fs = require("fs");
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

db.query("DESCRIBE orders", (err, rows) => {
    if (err) {
        console.error(err);
    } else {
        fs.writeFileSync("fields.txt", JSON.stringify(rows, null, 2));
    }
    db.end();
});
