
const mysql = require('mysql2');
require('dotenv').config({ path: '../../.env' }); // Adjust path if needed

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Aadhi@2004', // Adjust if needed, usually hardcoded in previous files as 'password' or similar
    database: 'chatbot_db'
});

db.query('DESCRIBE product_metrics', (err, rows) => {
    if (err) console.error(err);
    else console.log(rows);
    db.end();
});
