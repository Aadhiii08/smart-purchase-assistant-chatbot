const scraper = require('./services/amazonScraper');
const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
});

async function run() {
    // Get products with Amazon URLs
    const [rows] = await db.promise().query("SELECT id, amazon_url FROM products WHERE amazon_url IS NOT NULL");

    for (const row of rows) {
        console.log(`Processing Product ${row.id}: ${row.amazon_url}`);
        try {
            const data = await scraper.scrape(row.amazon_url);

            if (data) {
                // Update products table (image, rating if available? scraper didn't get rating yet, but got image)
                if (data.imageUrl) {
                    await db.promise().query("UPDATE products SET image_url = ? WHERE id = ?", [data.imageUrl, row.id]);
                    console.log(`Updated image for ID ${row.id}`);
                }

                // Update product_details
                // We construct a dynamic query based on what we found
                const fields = [];
                const values = [];

                Object.entries(data.details).forEach(([key, val]) => {
                    // Check if key is a valid column? We mapped them in scraper to be valid schema keys
                    fields.push(`${key} = ?`);
                    values.push(val);
                });

                if (data.aboutItem) {
                    fields.push("about_item = ?");
                    values.push(data.aboutItem);
                }

                if (data.price) {
                    // Parse price: Remove non-numeric chars except dot
                    const priceStr = data.price.replace(/[^0-9.]/g, '');
                    const priceVal = parseFloat(priceStr);

                    if (!isNaN(priceVal)) {
                        // Update product_variants offer_price
                        // We update ALL variants for this product for now, as we don't know which one specifically
                        await db.promise().query("UPDATE product_variants SET offer_price = ? WHERE product_id = ?", [priceVal, row.id]);
                        console.log(`Updated price for ID ${row.id} to ${priceVal}`);
                    }
                }

                if (fields.length > 0) {
                    values.push(row.id);
                    const sql = `UPDATE product_details SET ${fields.join(', ')} WHERE product_id = ?`;
                    await db.promise().query(sql, values);
                    console.log(`Updated details for ID ${row.id}`);
                }
            }
        } catch (e) {
            console.error(`Failed to process ID ${row.id}:`, e.message);
        }
    }

    db.end();
}

run();
