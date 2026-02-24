const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function checkPrices() {
    const connection = await mysql.createConnection(dbConfig);

    // Select verified products
    const [rows] = await connection.execute(`
        SELECT p.id, p.name, p.base_price, v.mrp, v.offer_price, p.image_url 
        FROM products p 
        JOIN product_variants v ON p.id = v.product_id 
        ORDER BY p.id DESC 
        LIMIT 20
    `);

    console.log("Latest 20 Products:");
    rows.forEach(r => {
        console.log(`ID: ${r.id}`);
        console.log(`Name: ${r.name.substring(0, 50)}...`);
        console.log(`Offer Price: ${r.base_price}`);
        console.log(`MRP: ${r.mrp}`);
        console.log(`Image: ${r.image_url ? 'Yes' : 'No'}`);
        console.log('---');
    });

    await connection.end();
}

checkPrices();
