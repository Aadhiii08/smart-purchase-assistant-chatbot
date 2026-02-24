const http = require('http');

http.get('http://localhost:3000/api/product/top-laptops', (resp) => {
    let data = '';

    resp.on('data', (chunk) => {
        data += chunk;
    });

    resp.on('end', () => {
        try {
            const json = JSON.parse(data);
            console.log("Status:", resp.statusCode);
            console.log("Count:", json.length);
            if (json.length > 0) {
                console.log("First Item:", JSON.stringify(json[0], null, 2));
            }
        } catch (e) {
            console.log("Error parsing JSON:", e.message);
            console.log("Raw Data:", data.substring(0, 200));
        }
    });

}).on("error", (err) => {
    console.log("Error: " + err.message);
});
