const mysql = require("mysql2");
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

db.query("SELECT id, name FROM products", (err, rows) => {
    if (err) console.error(err);
    else {
        console.log("Products:");
        rows.forEach(r => console.log(`${r.id}: ${r.name}`));
    }
    db.end();
});
