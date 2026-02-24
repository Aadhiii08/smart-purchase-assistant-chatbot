const http = require('http');

// ID 34 was the one we saw in verification
const id = 34;

http.get(`http://localhost:3000/api/product/${id}/details`, (resp) => {
    let data = '';

    resp.on('data', (chunk) => {
        data += chunk;
    });

    resp.on('end', () => {
        try {
            const json = JSON.parse(data);
            console.log("Status:", resp.statusCode);
            console.log("Product:", json.name);
            console.log("Specs:", JSON.stringify(json.specs, null, 2));
        } catch (e) {
            console.log("Error parsing JSON:", e.message);
            console.log("Raw Data:", data);
        }
    });

}).on("error", (err) => {
    console.log("Error: " + err.message);
});
