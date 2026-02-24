const db = require("../db");

exports.placeOrder = (req, res) => {
    const {
        user_id,
        items, // Array of { product_id, variant_id, quantity, price }
        payment_method,
        transaction_ref: raw_ref
    } = req.body;

    const transaction_ref = raw_ref ? raw_ref.trim() : null;
    const validMethod = payment_method === "UPI" ? "GPAY" : (payment_method || "COD");

    if (!user_id || !items || !items.length) {
        return res.status(400).json({ error: "Missing required fields or empty cart" });
    }

    const totalGrand = items.reduce((sum, i) => sum + (i.price * i.quantity), 0);

    const orderSql = `
        INSERT INTO orders
        (customer_id, product_id, variant_id, quantity, total_price,
         payment_method, order_status, payment_status, transaction_ref)
        VALUES (?, ?, ?, ?, ?, ?, 'CREATED', 'PAID', ?)
    `;

    // Note: We still keep product_id in 'orders' for legacy compatibility (first item)
    db.query(
        orderSql,
        [user_id, items[0].product_id, items[0].variant_id, items[0].quantity, totalGrand, validMethod, transaction_ref || null],
        (err, result) => {
            if (err) {
                console.error("ORDER INSERT ERROR", err);
                return res.status(500).json({ error: "Order failed" });
            }

            const orderId = result.insertId;
            const itemValues = items.map(i => [orderId, i.product_id, i.variant_id, i.quantity, i.price]);
            const itemSql = "INSERT INTO order_items (order_id, product_id, variant_id, quantity, price_at_purchase) VALUES ?";

            db.query(itemSql, [itemValues], (err2) => {
                if (err2) console.error("ORDER ITEMS ERROR", err2);
                res.json({ success: true, orderId });
            });
        }
    );
};


exports.getOrders = (req, res) => {
    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ error: "Missing user_id" });

    const sql = `
        SELECT o.*, p.name as product_name, p.image_url 
        FROM orders o 
        JOIN products p ON o.product_id = p.id 
        WHERE o.customer_id = ? 
        ORDER BY o.created_at DESC
    `;
    db.query(sql, [user_id], (err, rows) => {
        if (err) {
            console.error("GET ORDERS ERROR", err);
            return res.status(500).json({ error: "Failed to fetch orders" });
        }
        res.json(rows);
    });
};

exports.cancelOrder = (req, res) => {
    const { orderId } = req.params;
    const { user_id } = req.body;

    if (!orderId || !user_id) return res.status(400).json({ error: "Missing required fields" });

    // Check if order exists and belongs to user
    const checkSql = "SELECT * FROM orders WHERE id = ? AND customer_id = ?";
    db.query(checkSql, [orderId, user_id], (err, rows) => {
        if (err || !rows.length) return res.status(404).json({ error: "Order not found" });

        const order = rows[0];
        if (order.order_status === 'DELIVERED') {
            return res.status(400).json({ error: "Cannot cancel a delivered order" });
        }
        if (order.order_status === 'CANCELLED') {
            return res.status(400).json({ error: "Order is already cancelled" });
        }

        const cancelSql = "UPDATE orders SET order_status = 'CANCELLED', payment_status = 'REFUNDED' WHERE id = ?";
        db.query(cancelSql, [orderId], (err2) => {
            if (err2) return res.status(500).json({ error: "Failed to cancel order" });
            res.json({ success: true, message: "Order cancelled and refund initiated" });
        });
    });
};
