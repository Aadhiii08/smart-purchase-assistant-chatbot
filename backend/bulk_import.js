const { spawn } = require('child_process');
const path = require('path');

async function run() {
    console.log("Starting Bulk Import via Python Scraper...");

    const pythonScript = path.join(__dirname, 'scraper.py');

    // Check if python or python3 is available. Windows usually 'python'.
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';

    const scraper = spawn(pythonCmd, ['-u', pythonScript]); // -u for unbuffered output

    scraper.stdout.on('data', (data) => {
        process.stdout.write(data.toString());
    });

    scraper.stderr.on('data', (data) => {
        process.stderr.write(data.toString());
    });

    scraper.on('close', (code) => {
        console.log(`Python scraper process exited with code ${code}`);
        if (code === 0) {
            console.log("Bulk import completed successfully.");
        } else {
            console.error("Bulk import encountered errors.");
        }
    });
}

run();
