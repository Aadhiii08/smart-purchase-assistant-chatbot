const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

async function run() {
    try {
        const [rows] = await db.promise().query("SELECT id, name, base_price, amazon_url FROM products");
        console.log("ID | Price | Name | URL");
        console.log("---|---|---|---");
        rows.forEach(row => {
            console.log(`${row.id} | ${row.base_price} | ${row.name} | ${row.amazon_url}`);
        });
    } catch (e) {
        console.error(e);
    } finally {
        db.end();
    }
}

run();
