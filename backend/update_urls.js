const mysql = require("mysql2");
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

// Using the working amzn.to link for ID 3
const updates = [
    {
        id: 3, // HP Pavilion 14
        url: "https://amzn.to/4eXralD"
    }
];

const updateQuery = "UPDATE products SET amazon_url = ? WHERE id = ?";

updates.forEach(u => {
    db.query(updateQuery, [u.url, u.id], (err, result) => {
        if (err) console.error(`Error updating ID ${u.id}:`, err);
        else console.log(`Updated ID ${u.id} with ${u.url}`);
        db.end();
    });
});
