const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function checkData() {
    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute(`
        SELECT p.id, p.name, COUNT(v.id) as variant_count
        FROM products p
        LEFT JOIN product_variants v ON p.id = v.product_id
        GROUP BY p.id
    `);

    console.log("Products and Variant Counts:");
    console.table(rows);

    await connection.end();
}

checkData();
