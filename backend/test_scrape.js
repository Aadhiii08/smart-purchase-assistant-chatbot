const scraper = require('./services/amazonScraper');
const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

async function run() {
    // Select ID 3 specifically
    db.query("SELECT id, amazon_url FROM products WHERE id = 3", async (err, rows) => {
        if (err) {
            console.error(err);
            db.end();
            return;
        }

        const { id, amazon_url } = rows[0];
        console.log(`Testing scraper for Product ${id}: ${amazon_url}`);
        db.end();

        try {
            const data = await scraper.scrape(amazon_url);
            console.log("Scrape Result:", JSON.stringify(data, null, 2));
        } catch (e) {
            console.error("Scrape failed:", e);
        }
    });
}

run();
