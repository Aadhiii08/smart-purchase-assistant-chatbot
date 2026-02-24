const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

puppeteer.use(StealthPlugin());

class AmazonSearchScraper {
    async scrapeSearchResults(keyword) {
        console.log(`Searching Amazon for "${keyword}"...`);

        const browser = await puppeteer.launch({
            headless: "new",
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--disable-gpu'
            ]
        });

        try {
            const page = await browser.newPage();

            await page.setViewport({ width: 1366, height: 768 });
            await page.setExtraHTTPHeaders({
                'Accept-Language': 'en-US,en;q=0.9',
            });

            // Go to search page
            const searchUrl = `https://www.amazon.in/s?k=${encodeURIComponent(keyword)}`;
            await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
            await new Promise(r => setTimeout(r, 2000));

            // Soft Captcha Check
            const isSoftCaptcha = await page.evaluate(() => {
                return !!document.querySelector('button[alt="Continue shopping"]');
            });

            if (isSoftCaptcha) {
                console.log("Soft CAPTCHA detected on Search! Clicking...");
                await Promise.all([
                    page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
                    page.click('button[alt="Continue shopping"]')
                ]);
                await new Promise(r => setTimeout(r, 2000));
            }

            // Scroll to load lazy items
            await page.evaluate(async () => {
                await new Promise((resolve) => {
                    let totalHeight = 0;
                    const distance = 100;
                    const timer = setInterval(() => {
                        const scrollHeight = document.body.scrollHeight;
                        window.scrollBy(0, distance);
                        totalHeight += distance;

                        if (totalHeight >= scrollHeight - window.innerHeight) {
                            clearInterval(timer);
                            resolve();
                        }
                    }, 100);
                });
            });
            await new Promise(r => setTimeout(r, 2000));

            // Extract Links
            const products = await page.evaluate(() => {
                const results = [];
                // Standard search results s-result-item
                const items = document.querySelectorAll('[data-component-type="s-search-result"]');

                items.forEach(item => {
                    try {
                        // Title
                        const titleEl = item.querySelector('h2 a span');
                        if (!titleEl) return;
                        const title = titleEl.innerText.trim();

                        // Link
                        const linkEl = item.querySelector('h2 a');
                        if (!linkEl) return;
                        let link = linkEl.href;

                        // Clean link (remove ref references for database uniqueness validity if possible, but keep simple for now)
                        // But wait, link might be relative? No, .href returns absolute.

                        // Price (Rough check)
                        const priceEl = item.querySelector('.a-price .a-offscreen');
                        const price = priceEl ? priceEl.innerText.trim() : null;

                        // Image
                        const imgEl = item.querySelector('.s-image');
                        const image = imgEl ? imgEl.src : null;

                        if (title && link) {
                            results.push({ title, link, price, image });
                        }
                    } catch (e) { }
                });
                return results;
            });

            console.log(`Found ${products.length} products for "${keyword}".`);

            if (products.length === 0) {
                await page.screenshot({ path: 'debug_search_empty.webp', type: 'webp' });
                const fs = require('fs');
                const content = await page.content();
                fs.writeFileSync('debug_search.html', content);
            }

            return products;

        } catch (error) {
            console.error("Search scrape failed:", error);
            try {
                await page.screenshot({ path: 'debug_search_error.webp', type: 'webp' });
            } catch (e) { }
            return [];
        } finally {
            await browser.close();
        }
    }
}

module.exports = new AmazonSearchScraper();
