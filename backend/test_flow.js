const http = require('http');

function getJSON(url) {
    return new Promise((resolve, reject) => {
        http.get(url, (resp) => {
            let data = '';
            resp.on('data', chunk => data += chunk);
            resp.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    reject(e);
                }
            });
        }).on("error", reject);
    });
}

async function testFlow() {
    try {
        console.log("Fetching Top Laptops...");
        const products = await getJSON('http://localhost:3000/api/product/top-laptops');
        console.log(`Got ${products.length} products.`);

        if (products.length === 0) {
            console.log("No products found!");
            return;
        }

        const pid = products[0].id;
        console.log(`Testing View Details for ID: ${pid} (${products[0].name})...`);

        const details = await getJSON(`http://localhost:3000/api/product/${pid}/details`);
        console.log("Details received:");
        console.log("Name:", details.name);
        console.log("Variants:", details.variants.length);
        console.log("Specs Model:", details.specs.model_name);

    } catch (e) {
        console.error("Test Failed:", e.message);
    }
}

testFlow();
