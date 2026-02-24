const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function verify() {
    const connection = await mysql.createConnection(dbConfig);
    console.log("Connected.");

    // Join products and product_variants
    const [rows] = await connection.execute(`
        SELECT p.id, p.name, p.base_price, p.amazon_url, v.mrp, v.offer_price, v.emi_start 
        FROM products p 
        LEFT JOIN product_variants v ON p.id = v.product_id
        ORDER BY p.id DESC
        LIMIT 5
    `);

    console.log("Last 5 products:");
    rows.forEach(r => {
        console.log(`ID: ${r.id}`);
        console.log(`Name: ${r.name.substring(0, 50)}...`);
        console.log(`Base Price (Products): ${r.base_price}`);
        console.log(`MRP (Variant): ${r.mrp}`);
        console.log(`Offer Price (Variant): ${r.offer_price}`);
        console.log(`EMI (Variant): ${r.emi_start}`);
        console.log("---");
    });

    await connection.end();
}

verify();
