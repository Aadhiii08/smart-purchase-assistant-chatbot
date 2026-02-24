const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function checkData() {
    const conn = await mysql.createConnection(dbConfig);
    const [rows] = await conn.execute(`
        SELECT id, name, base_price, rating, image_url 
        FROM products 
        ORDER BY id DESC 
        LIMIT 5
    `);

    console.log("--- Recent Products ---");
    rows.forEach(r => {
        console.log(`[${r.id}] ${r.name.substring(0, 30)}... | ₹${r.base_price} | ⭐ ${r.rating} | Img: ${r.image_url ? 'Yes' : 'No'}`);
    });

    await conn.end();
}

checkData();
