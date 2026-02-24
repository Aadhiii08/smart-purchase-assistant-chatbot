const mysql = require("mysql2/promise");

const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function checkDummy() {
    const connection = await mysql.createConnection(dbConfig);

    // Look for the suspicious product
    const [rows] = await connection.execute(`
        SELECT * FROM products WHERE name LIKE '%Slim 5%'
    `);

    console.log("Found products matching 'Slim 5':");
    console.log(JSON.stringify(rows, null, 2));

    await connection.end();
}

checkDummy();
