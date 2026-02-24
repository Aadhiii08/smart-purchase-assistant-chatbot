const mysql = require("mysql2");
const fs = require("fs");
require("dotenv").config();

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004", // Hardcoded in other files, but better to use env if available. I'll stick to what I saw.
    database: "chatbot_db"
});

const tables = ["products", "product_details", "product_variants", "product_images"];

async function checkTables() {
    let output = "";

    for (const table of tables) {
        output += `\n--- ${table} ---\n`;
        try {
            const [rows] = await db.promise().query(`DESCRIBE ${table}`);
            rows.forEach(row => {
                output += `${row.Field} (${row.Type})\n`;
            });
        } catch (e) {
            output += `Error: ${e.message}\n`;
        }
    }

    console.log(output);
    fs.writeFileSync("db_structure.txt", output);
    db.end();
}

checkTables();
