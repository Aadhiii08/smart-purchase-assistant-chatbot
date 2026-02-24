const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

async function run() {
    console.log("--- Products ---");
    const [products] = await db.promise().query("SELECT id, name, amazon_url FROM products");
    console.log(JSON.stringify(products, null, 2));

    console.log("\n--- Variants (Prices) ---");
    const [variants] = await db.promise().query("SELECT product_id, color, offer_price FROM product_variants");
    console.log(JSON.stringify(variants, null, 2));

    db.end();
}

run();
