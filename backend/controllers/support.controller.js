const db = require("../db");

exports.raiseTicket = (req, res) => {
    const { user_id, order_id, issue_type, description } = req.body;

    if (!user_id || !issue_type || !description) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    const sql = `
        INSERT INTO support_tickets (user_id, order_id, issue_type, description, status)
        VALUES (?, ?, ?, ?, 'OPEN')
    `;

    db.query(sql, [user_id, order_id || null, issue_type, description], (err, result) => {
        if (err) {
            console.error("TICKET INSERT ERROR", err);
            return res.status(500).json({ error: "Failed to raise ticket" });
        }

        res.json({
            success: true,
            ticketId: result.insertId
        });
    });
};

exports.getTickets = (req, res) => {
    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ error: "Missing user_id" });

    const sql = "SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC";
    db.query(sql, [user_id], (err, rows) => {
        if (err) return res.status(500).json({ error: "Failed to fetch tickets" });
        res.json(rows);
    });
};
