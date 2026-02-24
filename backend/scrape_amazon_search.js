const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const mysql = require("mysql2/promise");
const fs = require('fs');

// puppeteer.use(StealthPlugin());

const category = process.argv[2] || 'laptop';
const searchQuery = category;

// Database Connection Config
const dbConfig = {
    host: "localhost",
    user: "root",
    password: "Aadhi@2004",
    database: "chatbot_db"
};

async function scrapeSearch(query) {
    console.log(`Starting search scraper for query: ${query}`);
    let browser;
    try {
        browser = await puppeteer.launch({
            headless: true,
            defaultViewport: null,
            args: ['--no-sandbox']
        });
        console.log("Browser launched.");
    } catch (launchError) {
        console.error("Failed to launch browser:", launchError);
        return [];
    }

    try {
        console.log("Creating new page...");
        const page = await browser.newPage();
        await page.setViewport({ width: 1366, height: 768 });

        // Go to Homepage first
        console.log("Navigating to Amazon Homepage...");
        await page.goto('https://www.amazon.in/', { waitUntil: 'domcontentloaded', timeout: 60000 });
        console.log("Homepage loaded.");

        try {
            console.log("Waiting for search box...");
            await page.waitForSelector('#twotabsearchtextbox', { timeout: 10000 });
            await page.type('#twotabsearchtextbox', query, { delay: 100 });
            console.log("Typing complete. Clicking search...");
            await Promise.all([
                page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
                page.click('#nav-search-submit-button')
            ]);
            console.log("Search submitted via typing.");
        } catch (searchError) {
            console.error("Search interaction failed:", searchError);
        }

        console.log("Navigation complete.");

        // Check content
        const title = await page.title();
        console.log("Page Title:", title);

        // Scroll to trigger lazy loading
        await page.evaluate(async () => {
            await new Promise((resolve) => {
                let totalHeight = 0;
                const distance = 100;
                const timer = setInterval(() => {
                    const scrollHeight = document.body.scrollHeight;
                    window.scrollBy(0, distance);
                    totalHeight += distance;

                    if (totalHeight >= scrollHeight || totalHeight > 4000) {
                        clearInterval(timer);
                        resolve();
                    }
                }, 100);
            });
        });

        // Loop top products details
        async function scrapeProductDetails(page, url) {
            try {
                console.log(`Navigating to product page: ${url}`);
                await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

                // Wait for critical elements
                try {
                    await page.waitForSelector('#productTitle', { timeout: 5000 });
                } catch (e) { console.log("Product title not found, might be captcha or error"); }

                const details = {};

                // Title
                let title = null;
                const titleSelectors = ['#productTitle', '#title', 'h1'];
                for (const sel of titleSelectors) {
                    const el = await page.$(sel);
                    if (el) {
                        title = await page.evaluate(el => el.innerText.trim(), el);
                        if (title) break;
                    }
                }
                if (title) details.title = title;

                // Price (Try multiple selectors)
                const priceSelectors = [
                    '.apexPriceToPay .a-offscreen',
                    '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen',
                    '.a-price.aok-align-center .a-offscreen',
                    '#priceblock_ourprice',
                    '#priceblock_dealprice',
                    '.a-price .a-offscreen' // Catch-all
                ];

                for (const sel of priceSelectors) {
                    const el = await page.$(sel);
                    if (el) {
                        const txt = await page.evaluate(el => el.innerText.trim(), el);
                        if (txt && /\d/.test(txt)) { // Must contain digits
                            details.priceStr = txt;
                            console.log(`Found Price: ${txt} using ${sel}`);
                            break;
                        }
                    }
                }

                // MRP
                const mrpSelectors = [
                    '.a-price.a-text-price .a-offscreen',
                    '#listPrice',
                    '.basisPrice .a-offscreen'
                ];
                for (const sel of mrpSelectors) {
                    const el = await page.$(sel);
                    if (el) {
                        const txt = await page.evaluate(el => el.innerText.trim(), el);
                        if (txt) {
                            details.mrpStr = txt;
                            break;
                        }
                    }
                }

                // Images (High Res)
                const imgEl = await page.$('#landingImage') || await page.$('#imgBlkFront') || await page.$('.a-dynamic-image');
                if (imgEl) details.imageUrl = await page.evaluate(el => el.src, imgEl);

                // EMI
                const userContent = await page.content();
                const emiMatch = userContent.match(/EMI starts at ₹([\d,]+)/);
                if (emiMatch) {
                    details.emi = parseFloat(emiMatch[1].replace(/,/g, ''));
                }

                // Colors
                details.colors = await page.evaluate(() => {
                    const colors = [];
                    // Try distinct variation list
                    const colorItems = document.querySelectorAll('#variation_color_name li, li[data-defaultasin]');
                    colorItems.forEach(item => {
                        const img = item.querySelector('img');
                        // Sometimes text is in a tooltip or aria-label
                        if (img) {
                            const alt = img.getAttribute('alt');
                            if (alt) colors.push(alt);
                        }
                    });
                    // Fallback: check dropdown
                    if (colors.length === 0) {
                        const dd = document.querySelector('#native_dropdown_selected_color_name');
                        if (dd) {
                            dd.querySelectorAll('option').forEach(o => {
                                if (o.innerText.trim() !== 'Select') colors.push(o.innerText.trim());
                            });
                        }
                    }
                    return colors.length > 0 ? colors : ['Standard'];
                });

                // Rating (from PDP)
                const ratingSelectors = ['#acrPopover', '#averageCustomerReviews', '.a-icon-star'];
                for (const sel of ratingSelectors) {
                    const el = await page.$(sel);
                    if (el) {
                        const txt = await page.evaluate(el => el.getAttribute('title') || el.innerText, el);
                        const match = txt.match(/([\d.]+) out of 5 stars/);
                        if (match) {
                            details.rating = parseFloat(match[1]);
                            break;
                        }
                        // Try just number match
                        const simpleMatch = txt.match(/^([\d.]+)$/);
                        if (simpleMatch) {
                            details.rating = parseFloat(simpleMatch[1]);
                            break;
                        }
                    }
                }

                return details;

            } catch (error) {
                console.error(`Error scraping PDP ${url}:`, error.message);
                return null;
            }
        }

        // Parse Products (Initial Search Results)
        const products = await page.evaluate(() => {
            let items = document.querySelectorAll('div[data-component-type="s-search-result"]');
            if (items.length === 0) items = document.querySelectorAll('.s-result-item[data-uuid]');

            const results = [];
            items.forEach(item => {
                const asin = item.getAttribute('data-asin');
                if (!asin) return;

                const titleEl = item.querySelector('h2 a span') || item.querySelector('h2 span');
                const title = titleEl ? titleEl.innerText.trim() : null;
                const priceEl = item.querySelector('.a-price .a-offscreen');
                const priceText = priceEl ? priceEl.innerText.trim() : null;
                const imageEl = item.querySelector('.s-image');
                const imageUrl = imageEl ? imageEl.src : null;
                const ratingEl = item.querySelector('span[aria-label*="out of 5 stars"]');
                let rating = 0;
                if (ratingEl) {
                    const rText = ratingEl.getAttribute('aria-label');
                    const match = rText.match(/([\d.]+)/);
                    if (match) rating = parseFloat(match[1]);
                }

                // Rating Count
                const reviewCountEl = item.querySelector('span[aria-label*="ratings"]'); // "1,234 ratings" usually unused but helpful
                // Better approach for count: neighboring span to rating
                const ratingRow = item.querySelectorAll('.a-row.a-size-small span');
                let ratingCount = 0;
                if (ratingRow.length > 0) {
                    const lastSpan = ratingRow[ratingRow.length - 1];
                    const countText = lastSpan.getAttribute('aria-label') || lastSpan.innerText;
                    if (countText) {
                        const match = countText.replace(/,/g, '').match(/(\d+)/);
                        if (match) ratingCount = parseInt(match[0]);
                    }
                }

                // Bought Last Month
                // Look for text "bought in past month"
                const boughtEl = Array.from(item.querySelectorAll('span')).find(el => el.innerText.includes('bought in past month'));
                let boughtCount = 0;
                if (boughtEl) {
                    const text = boughtEl.innerText; // "500+ bought in past month"
                    const match = text.match(/([\d,]+)[Kk\+]*/);
                    if (match) {
                        let num = parseFloat(match[1].replace(/,/g, ''));
                        if (text.includes('K') || text.includes('k')) num *= 1000;
                        boughtCount = num;
                    }
                }

                if (title && priceText) {
                    results.push({
                        asin,
                        title,
                        priceStr: priceText,
                        imageUrl,
                        rating,
                        ratingCount,
                        boughtCount,
                        productUrl: `https://www.amazon.in/dp/${asin}`
                    });
                }
            });
            return results;
        });

        console.log(`Found ${products.length} products in search.`);

        // Limit to Top 5 for Detailed Scraping
        const topProducts = products.slice(0, 5);
        const detailedProducts = [];

        for (const p of topProducts) {
            console.log(`Deep scraping: ${p.title.substring(0, 30)}...`);
            const details = await scrapeProductDetails(page, p.productUrl);

            if (details) {
                // Merge details
                p.title = details.title || p.title;
                p.priceStr = details.priceStr || p.priceStr;
                p.mrpStr = details.mrpStr;
                p.imageUrl = details.imageUrl || p.imageUrl;
                p.emi = details.emi;
                p.colors = details.colors;
                if (details.rating) p.rating = details.rating; // Use PDP rating if found
                detailedProducts.push(p);
            } else {
                detailedProducts.push(p);
            }
            await new Promise(r => setTimeout(r, 2000 + Math.random() * 2000));
        }

        return detailedProducts;

    } catch (e) {
        console.error("Scraping error:", e);
        return [];
    } finally {
        if (browser) await browser.close();
    }
}

async function updateDatabase(products) {
    if (products.length === 0) return;

    const connection = await mysql.createConnection(dbConfig);
    console.log("Connected to database.");

    try {
        for (const p of products) {
            try {
                const price = parseFloat(p.priceStr.replace(/[^0-9.]/g, ''));
                const mrp = p.mrpStr ? parseFloat(p.mrpStr.replace(/[^0-9.]/g, '')) : (price * 1.2);

                // Check if product exists
                const [rows] = await connection.execute("SELECT id FROM products WHERE amazon_url = ?", [p.productUrl]);
                let pid;

                console.log(`[DEBUG] Processing '${p.title.substring(0, 20)}...' | Raw Price: '${p.priceStr}' | Parsed Price: ${price} | Img: ${p.imageUrl ? 'Yes' : 'No'}`);

                if (rows.length > 0) {
                    pid = rows[0].id;
                    await connection.execute(`UPDATE products SET base_price=?, rating=?, image_url=?, name=? WHERE id=?`,
                        [price, p.rating || 0, p.imageUrl, p.title, pid]);
                    console.log(`[DEBUG] Updated Product ID ${pid} with Price: ${price}`);
                } else {
                    console.log(`Inserting new product: ${p.title.substring(0, 30)}...`);
                    const [res] = await connection.execute(`
                        INSERT INTO products (name, category, description, base_price, image_url, rating, bestseller, is_active, product_type, amazon_url)
                        VALUES (?, 'Laptop', ?, ?, ?, ?, 0, 1, 'Electronics', ?)
                    `, [p.title, p.title, price, p.imageUrl, p.rating || 0, p.productUrl]);
                    pid = res.insertId;
                }

                // Handle Colors/Variants
                const colors = p.colors && p.colors.length > 0 ? p.colors : ['Standard'];

                try {
                    await connection.execute("DELETE FROM product_variants WHERE product_id = ?", [pid]);
                    for (const color of colors) {
                        await connection.execute(`
                            INSERT INTO product_variants (product_id, color, mrp, offer_price, emi_start, stock)
                            VALUES (?, ?, ?, ?, ?, ?)
                        `, [pid, color, mrp, price, p.emi || 0, 10]);
                    }
                } catch (variantError) {
                    console.warn(`Skipping variant update for product ${pid} due to constraint: ${variantError.message}`);
                }

                // Parse details
                const parseSpec = (regex) => {
                    const match = p.title.match(regex);
                    return match ? match[0] : null;
                };

                const details = {
                    model_name: p.title.split(' ').slice(0, 3).join(' '),
                    screen_size: parseSpec(/\d+(\.\d+)?\s*inch/i),
                    cpu_model: parseSpec(/(Intel Core i\d+|AMD Ryzen \d+|Apple M\d+|MediaTek|Snapdragon)/i),
                    ram_size: parseSpec(/\d+\s*GB/i),
                    storage: parseSpec(/\d+\s*(GB|TB)\s*(SSD|HDD)/i) || parseSpec(/\d+\s*(GB|TB)/i),
                    operating_system: parseSpec(/(Windows \d+|macOS|Chrome OS|DOS|Linux)/i),
                    graphics_card: parseSpec(/(Intel Iris|Intel UHD|AMD Radeon|NVIDIA GeForce \w+)/i),
                    about_item: p.title
                };

                const [dets] = await connection.execute("SELECT id FROM product_details WHERE product_id = ?", [pid]);
                if (dets.length > 0) {
                    await connection.execute(`
                        UPDATE product_details 
                        SET model_name=?, screen_size=?, cpu_model=?, ram_size=?, storage=?, operating_system=?, graphics_card=?, about_item=?
                        WHERE product_id = ?
                    `, [details.model_name, details.screen_size, details.cpu_model, details.ram_size, details.storage, details.operating_system, details.graphics_card, details.about_item, pid]);
                } else {
                    await connection.execute(`
                        INSERT INTO product_details (product_id, model_name, screen_size, cpu_model, ram_size, storage, operating_system, graphics_card, about_item)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    `, [pid, details.model_name, details.screen_size, details.cpu_model, details.ram_size, details.storage, details.operating_system, details.graphics_card, details.about_item]);
                }

                // Update Metrics
                const [metrics] = await connection.execute("SELECT product_id FROM product_metrics WHERE product_id = ?", [pid]);
                if (metrics.length > 0) {
                    await connection.execute("UPDATE product_metrics SET rating_count=?, bought_last_month=? WHERE product_id=?",
                        [p.ratingCount || 0, p.boughtCount || 0, pid]);
                } else {
                    await connection.execute("INSERT INTO product_metrics (product_id, rating_count, bought_last_month) VALUES (?, ?, ?)",
                        [pid, p.ratingCount || 0, p.boughtCount || 0]);
                }

            } catch (err) {
                console.error(`Error updating product: ${err.message}`);
            }
        }
    } catch (e) {
        console.error("Database error:", e);
    } finally {
        await connection.end();
    }
}

async function main() {
    const products = await scrapeSearch(searchQuery);
    await updateDatabase(products);
    console.log("Done.");
}

main();
