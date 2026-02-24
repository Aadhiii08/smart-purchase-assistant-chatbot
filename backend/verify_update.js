const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

async function verify() {
    const [products] = await db.promise().query("SELECT id, name, image_url FROM products");
    const [variants] = await db.promise().query("SELECT product_id, offer_price FROM product_variants");
    const [details] = await db.promise().query("SELECT product_id, model_name, cpu_model FROM product_details");

    console.log("--- Products ---");
    products.forEach(p => console.log(`${p.id}: ${p.name.substring(0, 30)}... | IMG: ${p.image_url ? 'Yes' : 'No'}`));

    console.log("\n--- Prices ---");
    variants.forEach(v => console.log(`Prod ${v.product_id}: ₹${v.offer_price}`));

    console.log("\n--- Details ---");
    details.forEach(d => console.log(`Prod ${d.product_id}: ${d.model_name} | ${d.cpu_model}`));

    db.end();
}

verify();
