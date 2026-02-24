const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function checkRatings() {
    const connection = await mysql.createConnection(dbConfig);

    // Select verified products
    const [rows] = await connection.execute(`
        SELECT name, rating, rating_count FROM products p
        LEFT JOIN product_metrics m ON p.id = m.product_id
        WHERE p.is_active = 1
        ORDER BY p.id DESC
        LIMIT 5
    `);

    console.log("Product Ratings Check:");
    rows.forEach(r => {
        const status = r.rating > 0 ? "✅ PASS" : "❌ FAIL";
        console.log(`${status} | ${r.rating} stars | ${r.rating_count} ratings | ${r.name.substring(0, 30)}...`);
    });

    await connection.end();
}

checkRatings();
