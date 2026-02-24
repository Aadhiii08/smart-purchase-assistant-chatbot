const puppeteer = require('puppeteer-extra');
async function test() {
    try {
        console.log("Launching browser...");
        const browser = await puppeteer.launch({
            headless: false,
            args: ['--no-sandbox']
        });
        console.log("Browser launched. New page...");
        const page = await browser.newPage();
        console.log("Navigating to google...");
        await page.goto('https://www.google.com', { timeout: 30000 });
        console.log("Page title:", await page.title());
        await browser.close();
        console.log("Success.");
    } catch (e) {
        console.error("Error:", e);
    }
}
test();
