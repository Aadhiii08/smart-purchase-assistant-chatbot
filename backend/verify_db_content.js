const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

async function run() {
    const [rows] = await db.promise().query("SELECT p.id, p.name, p.base_price, pd.model_name FROM products p JOIN product_details pd ON p.id = pd.product_id");
    console.log("Verified Products:", JSON.stringify(rows, null, 2));
    db.end();
}

run();
