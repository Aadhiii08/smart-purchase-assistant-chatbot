const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function cleanDB() {
    const connection = await mysql.createConnection(dbConfig);
    console.log("Cleaning database...");

    // Disable foreign key checks to allow truncation
    await connection.execute("SET FOREIGN_KEY_CHECKS = 0");

    await connection.execute("TRUNCATE TABLE product_metrics");

    await connection.execute("TRUNCATE TABLE product_variants");
    await connection.execute("TRUNCATE TABLE product_details");
    await connection.execute("TRUNCATE TABLE products");

    await connection.execute("SET FOREIGN_KEY_CHECKS = 1");

    console.log("Database cleared.");
    await connection.end();
}

cleanDB();
