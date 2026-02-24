const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

puppeteer.use(StealthPlugin());

class AmazonScraper {
    async scrape(url, useApi = false) { // Placeholder for API toggle later
        console.log(`Starting scrape for ${url}...`);

        const browser = await puppeteer.launch({
            headless: "new",
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage', // Docker/low memory usage
                '--disable-accelerated-2d-canvas',
                '--disable-gpu'
            ]
        });

        try {
            const page = await browser.newPage();

            // Randomize viewport slightly
            await page.setViewport({
                width: 1366 + Math.floor(Math.random() * 100),
                height: 768 + Math.floor(Math.random() * 100)
            });

            // Extra headers (StealthPlugin handles User-Agent, but these help)
            await page.setExtraHTTPHeaders({
                'Accept-Language': 'en-US,en;q=0.9',
            });

            console.log("Navigating to page...");
            await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); // Increased timeout

            // Simulate human behavior: scroll down a bit
            await page.evaluate(() => {
                window.scrollBy(0, window.innerHeight);
            });
            await new Promise(r => setTimeout(r, 2000 + Math.random() * 1000));

            // Debug: Screenshot
            await page.screenshot({ path: 'debug_amazon.webp', type: 'webp' });

            // Check for CAPTCHA (Hard and Soft)
            const titleText = await page.title();
            console.log("Page Title:", titleText);

            // Check for "Soft" Captcha (Continue shopping button)
            const isSoftCaptcha = await page.evaluate(() => {
                return !!document.querySelector('button[alt="Continue shopping"]');
            });

            if (isSoftCaptcha) {
                console.log("Soft CAPTCHA (Continue shopping) detected! Attempting to click...");
                await Promise.all([
                    page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
                    page.click('button[alt="Continue shopping"]')
                ]);
                await new Promise(r => setTimeout(r, 2000)); // Wait a bit more
            }

            const isHardCaptcha = await page.evaluate(() => {
                return document.body.innerText.includes("Enter the characters you see below") ||
                    document.title.includes("Robot Check") ||
                    document.querySelector('form[action="/errors/validateCaptcha"]');
            });

            if (isHardCaptcha) {
                console.log("Hard CAPTCHA detected! Stealth failed.");
                // TODO: Trigger API fallback
                return null;
            }

            // --- Data Extraction ---
            const data = await page.evaluate(() => {
                const getText = (selectors) => {
                    for (const sel of selectors) {
                        const el = document.querySelector(sel);
                        if (el) return el.innerText.trim();
                    }
                    return null;
                };

                const getSrc = (selectors) => {
                    for (const sel of selectors) {
                        const el = document.querySelector(sel);
                        if (el) return el.src;
                    }
                    return null;
                };

                // Title
                const title = getText(['#productTitle', '#title', 'h1']);

                // Price
                let price = getText([
                    '.a-price .a-offscreen',
                    '#priceblock_ourprice',
                    '#priceblock_dealprice',
                    '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen',
                    '.a-price span[aria-hidden="true"]'
                ]);

                // Image
                const imageUrl = getSrc(['#landingImage', '#imgTagWrapperId img', '#main-image', '.a-dynamic-image']);

                // About Item
                const aboutItem = Array.from(document.querySelectorAll('#feature-bullets li span.a-list-item'))
                    .map(el => el.innerText.trim())
                    .filter(text => text.length > 0)
                    .join('\n');

                // Technical Details
                const details = {};
                const rows = document.querySelectorAll('table tr');

                rows.forEach(row => {
                    const keyEl = row.querySelector('th, td.label');
                    const valEl = row.querySelector('td, td.value');
                    if (keyEl && valEl) {
                        const key = keyEl.innerText.trim().toLowerCase();
                        const val = valEl.innerText.trim();

                        // Map internal keys to schema keys
                        if (key.includes('model') && !key.includes('year')) details['model_name'] = val;
                        if (key.includes('screen') || key.includes('display')) details['screen_size'] = val;
                        if (key.includes('processor') || key.includes('cpu')) details['cpu_model'] = val;
                        if (key.includes('ram') || key.includes('memory')) details['ram_size'] = val;
                        if (key.includes('hard drive') || key.includes('storage') || key.includes('disk')) details['storage'] = val;
                        if (key.includes('operating system') || key.includes('os')) details['operating_system'] = val;
                        if (key.includes('graphics') || key.includes('gpu')) details['graphics_card'] = val;
                        if (key.includes('special')) details['special_feature'] = val;
                    }
                });

                // Fallback for details if table parsing failed (sometimes in separate divs)
                if (Object.keys(details).length === 0) {
                    const technicalDetailsDiv = document.querySelector('#productDetails_techSpec_section_1');
                    if (technicalDetailsDiv) {
                        technicalDetailsDiv.querySelectorAll('tr').forEach(row => {
                            const key = row.querySelector('th').innerText.trim().toLowerCase();
                            const val = row.querySelector('td').innerText.trim();
                            if (key.includes('model') && !key.includes('year')) details['model_name'] = val;
                            if (key.includes('screen') || key.includes('display')) details['screen_size'] = val;
                            if (key.includes('processor') || key.includes('cpu')) details['cpu_model'] = val;
                            if (key.includes('ram') || key.includes('memory')) details['ram_size'] = val;
                            if (key.includes('hard drive') || key.includes('storage') || key.includes('disk')) details['storage'] = val;
                            if (key.includes('operating system') || key.includes('os')) details['operating_system'] = val;
                            if (key.includes('graphics') || key.includes('gpu')) details['graphics_card'] = val;
                        });
                    }
                }

                return { title, price, imageUrl, aboutItem, details };
            });

            console.log(`Scraped: ${data.title ? data.title.substring(0, 50) : 'NO TITLE FOUND'}`);

            if (!data.title) {
                const fs = require('fs');
                const content = await page.content();
                fs.writeFileSync('debug.html', content);
                console.log("Saved debug.html for inspection");
            }

            return data;

        } catch (error) {
            console.error("Scraping failed:", error.message);
            // Snapshot on error too
            try {
                await page.screenshot({ path: 'error_snapshot.webp', type: 'webp' });
                const fs = require('fs');
                const content = await page.content();
                fs.writeFileSync('error_debug.html', content);
            } catch (params) { }
            return null; // Return null to indicate failure
        } finally {
            await browser.close();
        }
    }
}

module.exports = new AmazonScraper();
