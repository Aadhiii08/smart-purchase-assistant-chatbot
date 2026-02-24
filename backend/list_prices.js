const mysql = require('mysql2');
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Aadhi@2004',
    database: 'chatbot_db'
});

const sql = `
  SELECT p.name, MIN(v.offer_price) as price
  FROM products p
  JOIN product_variants v ON p.id = v.product_id
  GROUP BY p.id
`;

const fs = require('fs');
db.query(sql, (err, rows) => {
    if (err) console.error(err);
    else {
        const data = rows.map(r => `${r.name}: ₹${r.price}`).join('\n');
        fs.writeFileSync('prices.txt', data);
    }
    db.end();
});
