const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function checkMetrics() {
    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute(`
        SELECT * FROM product_metrics
    `);

    console.log("Product Metrics:");
    console.table(rows);

    await connection.end();
}

checkMetrics();
