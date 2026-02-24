const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'Aadhi@2004',
    database: process.env.DB_NAME || 'chatbot_db',
    multipleStatements: true
});

const sqlFile = path.join(__dirname, 'update_schema.sql');
const sql = fs.readFileSync(sqlFile, 'utf8');

db.connect(err => {
    if (err) {
        console.error('❌ Connection failed:', err);
        process.exit(1);
    }
    console.log('✅ Connected to MySQL');

    db.query(sql, (err, result) => {
        if (err) {
            console.error('❌ Schema update failed:', err);
        } else {
            console.log('✅ Schema updated successfully');
            console.log(result);
        }
        db.end();
    });
});
