const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function checkDetails() {
    const connection = await mysql.createConnection(dbConfig);

    // Select verified products with new fields
    const [rows] = await connection.execute(`
        SELECT p.id, p.name, p.base_price, p.rating, v.mrp, v.offer_price, v.color, v.emi_start, p.image_url,
               m.rating_count, m.bought_last_month
        FROM products p 
        JOIN product_variants v ON p.id = v.product_id 
        LEFT JOIN product_metrics m ON p.id = m.product_id
        ORDER BY p.id DESC 
        LIMIT 10
    `);

    console.log("Latest Products with Details:");
    rows.forEach(r => {
        console.log(`ID: ${r.id}`);
        console.log(`Name: ${r.name.substring(0, 40)}...`);
        console.log(`Offer: ${r.base_price}, MRP: ${r.mrp}`);
        console.log(`Rating: ${r.rating || "N/A"}`); // Check rating
        console.log(`EMI Start: ${r.emi_start}`);
        console.log(`Color: ${r.color}`);
        console.log(`Social: ${r.rating_count} ratings | ${r.bought_last_month} bought`);
        console.log('---');
    });

    await connection.end();
}

checkDetails();
