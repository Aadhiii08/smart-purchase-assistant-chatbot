const db = require("../db");

exports.simulatePayment = (req, res) => {
    const { transaction_ref, amount } = req.body;

    if (!transaction_ref || !amount) {
        return res.status(400).json({ error: "Missing transaction details" });
    }

    const sql = "INSERT INTO verified_utrs (utr, amount, status) VALUES (?, ?, 'SUCCESS')";
    db.query(sql, [transaction_ref, amount], (err, result) => {
        if (err) {
            console.error("SIMULATION ERROR", err);
            return res.status(500).json({ error: "Simulation failed" });
        }
        res.json({ success: true, utr: transaction_ref });
    });
};
