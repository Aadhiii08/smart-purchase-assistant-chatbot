const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function checkProduct() {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute("SELECT id, name, base_price, amazon_url FROM products WHERE name LIKE '%Lenovo IdeaPad Slim 5%'");
    console.log(rows);
    await connection.end();
}

checkProduct();
