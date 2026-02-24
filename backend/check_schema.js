
const mysql = require('mysql2');
require('dotenv').config({ path: '../../.env' });

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Aadhi@2004',
    database: 'chatbot_db'
});

db.query(`
    SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'chatbot_db' AND TABLE_NAME = 'product_metrics'
`, (err, rows) => {
    if (err) console.error(err);
    else console.table(rows);
    db.end();
});
